import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, ChevronDown, Heart, Search, ShoppingBag, SlidersHorizontal, X, Check, ShieldCheck, PackageCheck, Shirt, Sparkles, Menu, UserRound, Minus, Plus } from 'lucide-react'
import { addCartItem, getCart, updateCartQuantity, removeCartItem, emptyCart, type Cart } from './cart'
import AuthPanel from './AuthPanel'
import { getSession, type Customer } from './auth'
import { getCategories, getProducts, getProduct, formatPrice, imageFor, type Category, type Product, type Variant } from './api'

type Sort = 'featured' | 'price-low' | 'price-high'
const categoryImages: Record<string, string> = {
  men: '/images/black-tee.webp', women: '/images/linen-shirt.webp', kids: '/images/kids-tee.webp',
}

function ProductImage({ product, className = '' }: { product: Pick<Product, 'name'|'slug'>; className?: string }) {
  const src = imageFor(product.slug)
  return src ? <img className={className} src={src} alt={product.name} loading="lazy" /> : <div className={`image-fallback ${className}`}><Shirt size={48} strokeWidth={1} /><span>{product.name}</span></div>
}

function ProductCard({ product, saved, toggleSaved, open }: { product: Product; saved: boolean; toggleSaved: () => void; open: () => void }) {
  const available = product.variants.some(v => v.in_stock && v.stock > 0)
  const sizes = [...new Set(product.variants.map(v => v.size))]
  return <article className="product-card">
    <div className="product-image">
      <button className="image-button" onClick={open} aria-label={`View ${product.name}`}><ProductImage product={product} /></button>
      <span className={`product-tag ${!available ? 'muted-tag' : ''}`}>{available ? 'Everyday edit' : 'Sold out'}</span>
      <button className={`heart icon-button ${saved ? 'is-saved' : ''}`} onClick={toggleSaved} aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`} aria-pressed={saved}><Heart size={18} fill={saved ? 'currentColor' : 'none'} /></button>
    </div>
    <div className="product-information">
      <p className="eyebrow">{product.category.name}</p>
      <button className="product-title" onClick={open}>{product.name}</button>
      <div className="product-bottom"><span className="price">{formatPrice(product.price)}</span><span className="sizes">{sizes.join(' · ')}</span></div>
      <button className="outline-button choose" onClick={open}>Choose size <ArrowUpRight size={15} /></button>
    </div>
  </article>
}

function Modal({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current
    if (el && !el.open) el.showModal()
    return () => { if (el?.open) el.close() }
  }, [])
  return <dialog ref={dialog} className="modal" aria-label={label} onCancel={e => {e.preventDefault(); onClose()}} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="modal-content"><button className="icon-button close-modal" aria-label="Close" onClick={onClose}><X size={22} /></button>{children}</div>
  </dialog>
}

function ProductDetail({ id, onClose, onAdd }: { id: number; onClose: () => void; onAdd: (product: Product, variant: Variant) => void }) {
  const [product, setProduct] = useState<Product | null>(null)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<number | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    getProduct(id, controller.signal).then(setProduct).catch(e => { if (e.name !== 'AbortError') setError(e.message) })
    return () => controller.abort()
  }, [id])
  const variant = product?.variants.find(v => v.id === selected)
  return <Modal label="Product details" onClose={onClose}>
    {error ? <div className="modal-message"><h2>Unable to load product</h2><p>{error}</p><button className="dark-button" onClick={onClose}>Back to collection</button></div> : !product ? <p className="modal-message" role="status">Loading product details…</p> : <div className="detail-grid">
      <ProductImage product={product} />
      <div className="detail-info"><p className="eyebrow">{product.category.name} / The everyday edit</p><h2>{product.name}</h2><p className="detail-price">{formatPrice(product.price)}</p><p>{product.description}</p>
        <h3>Select a size and colour</h3><div className="variant-grid">
          {product.variants.map(v => <button key={v.id} className={`variant ${selected === v.id ? 'selected-variant' : ''}`} disabled={!v.in_stock || v.stock <= 0} onClick={() => setSelected(v.id)} aria-pressed={selected === v.id} aria-label={`${v.color} ${v.size}${v.in_stock && v.stock > 0 ? '' : ' out of stock'}`}><strong>{v.size}</strong><span>{v.color}</span><small>{v.in_stock && v.stock > 0 ? `${v.stock} in stock` : 'Out of stock'}</small></button>)}
        </div>{variant && <p className="variant-note"><Check size={16} /> {variant.sku} selected</p>}
        <button className="dark-button add-bag" disabled={!variant} onClick={() => {if (variant) {onAdd(product, variant); onClose()}}}><ShoppingBag size={19} /> Add to bag</button><small className="demo-note">Sign in to save your bag. No payment or order is created yet.</small>
      </div>
    </div>}
  </Modal>
}

export default function App() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [category, setCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [inStock, setInStock] = useState(false)
  const [sort, setSort] = useState<Sort>('featured')
  const [saved, setSaved] = useState<number[]>([])
  const [wishlistOnly, setWishlistOnly] = useState(false)
  const [detailId, setDetailId] = useState<number | null>(null)
  const [cart, setCart] = useState<Cart>(emptyCart)
  const [cartBusy, setCartBusy] = useState(false)
  const [cartError, setCartError] = useState('')
  const [bagOpen, setBagOpen] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const [notice, setNotice] = useState('')
  const [user, setUser] = useState<Customer | null>(null)
  const [accountOpen, setAccountOpen] = useState(false)
  const collection = useRef<HTMLElement>(null)
  const cartRevision = useRef(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setError('')
    Promise.all([getProducts(controller.signal), getCategories(controller.signal)])
      .then(([productData, categoryData]) => { setProducts(productData); setCategories(categoryData); setLoading(false) })
      .catch(e => { if (e.name !== 'AbortError') { setError(e.message); setLoading(false) } })
    return () => controller.abort()
  }, [refresh])

  useEffect(() => {
    const controller = new AbortController()
    getSession(controller.signal).then(session=>setUser(session.user ?? null)).catch(()=>{})
    return ()=>controller.abort()
  }, [])

  const userId = user?.id
  useEffect(() => {
    setCart(emptyCart); setCartError('')
    const revision = ++cartRevision.current
    if (!userId) return
    const controller = new AbortController()
    getCart(controller.signal).then(value=>{if(cartRevision.current===revision)setCart(value)}).catch(e=>{if(e.name!=='AbortError' && cartRevision.current===revision)setCartError(e.message)})
    return ()=>controller.abort()
  }, [userId])

  const filtered = useMemo(() => {
    const word = search.trim().toLowerCase()
    const result = products.filter(p =>
      (category === 'all' || p.category.slug === category) &&
      (!word || `${p.name} ${p.category.name} ${p.variants.map(v=>v.color).join(' ')}`.toLowerCase().includes(word)) &&
      (!inStock || p.variants.some(v=>v.in_stock && v.stock > 0)) &&
      (!wishlistOnly || saved.includes(p.id)))
    if (sort === 'price-low') result.sort((a,b)=>Number(a.price)-Number(b.price))
    if (sort === 'price-high') result.sort((a,b)=>Number(b.price)-Number(a.price))
    return result
  }, [products, category, search, inStock, sort, wishlistOnly, saved])

  function browse(slug = 'all') {
    setCategory(slug); setWishlistOnly(false); setMobileNav(false)
    collection.current?.scrollIntoView({ behavior: 'smooth' })
  }
  function toggleSaved(id: number) { setSaved(prev=>prev.includes(id) ? prev.filter(x=>x!==id) : [...prev,id]) }
  async function cartAction(action: () => Promise<Cart>, message: string) {
    if (cartBusy) return
    const revision=++cartRevision.current
    setCartBusy(true);setCartError('');setNotice('')
    try {
      const value=await action()
      if(cartRevision.current===revision){setCart(value);setNotice(message)}
    } catch(e) {
      if(cartRevision.current===revision){
        setCartError(e instanceof Error ? e.message : 'Unable to update your bag.')
        try {const value=await getCart();if(cartRevision.current===revision)setCart(value)} catch {}
      }
    } finally {setCartBusy(false)}
  }
  function addBag(product: Product, variant: Variant) {
    if (!user) {setAccountOpen(true);return}
    setBagOpen(true)
    void cartAction(()=>addCartItem(variant.id), `${product.name} (${variant.size}) added to your bag.`)
  }
  function openBag() {
    setBagOpen(true);setNotice('')
    if(user) void cartAction(getCart, '')
  }
  const bagCount = user ? cart.item_count : 0


  return <div className="app">
    <div className="announcement"><Sparkles size={14} /><span>THE EVERYDAY EDIT</span><span className="announcement-divider" /> <span>Fashion for every generation</span><span className="announcement-divider" /><span>Portfolio demo · INR</span></div>
    <header className="site-header">
      <div className="header-inner">
        <button className="icon-button mobile-menu" aria-label="Toggle menu" onClick={()=>setMobileNav(!mobileNav)}><Menu /></button>
        <a href="#" className="wordmark" aria-label="AVATAR home">AV<span className="logo-accent">A</span>TAR<span className="wordmark-dot">.</span></a>
        <nav className={`main-nav ${mobileNav ? 'nav-open' : ''}`} aria-label="Main navigation">
          <button onClick={()=>browse('all')}>New In</button>
          <button onClick={()=>browse('men')}>Men</button><button onClick={()=>browse('women')}>Women</button><button onClick={()=>browse('kids')}>Kids</button>
          <button onClick={()=>browse('all')}>Collections</button>
        </nav>
        <div className="header-actions">
          <form className="search-form" role="search" onSubmit={e=>{e.preventDefault();collection.current?.scrollIntoView({behavior:'smooth'})}}><Search size={17}/><input aria-label="Search products" placeholder="Search fashion" value={search} onChange={e=>setSearch(e.target.value)}/></form>
          <button className={`icon-button header-wishlist ${wishlistOnly?'is-saved':''}`} aria-label="Show wishlist" onClick={()=>{setWishlistOnly(!wishlistOnly);setCategory('all');collection.current?.scrollIntoView({behavior:'smooth'})}}><Heart size={21}/>{saved.length>0 && <span className="count">{saved.length}</span>}</button>
          <button className="icon-button account-button" aria-label={user ? 'Account: ' + user.username : 'Open account'} onClick={()=>setAccountOpen(true)}><UserRound size={21}/>{user && <span className="account-dot" />}</button>
          <button className="icon-button bag-button" aria-label={`Open shopping bag (${bagCount} items)`} onClick={openBag}><ShoppingBag size={21}/><span className="count">{bagCount}</span></button>
        </div>
      </div>
    </header>

    <main className="page-shell">
      <section className="hero" aria-labelledby="hero-heading">
        <div className="hero-copy">
          <p className="eyebrow hero-eyebrow"><span className="tiny-line"/> NEW SEASON / THE EVERYDAY EDIT</p>
          <h1 id="hero-heading">Wear it.<br/>Make it <em>yours.</em></h1>
          <p>Considered essentials for every kind of day. Discover modern fashion for men, women and little ones.</p>
          <div className="hero-actions"><button className="dark-button" onClick={()=>browse()}>Explore collection <ArrowRight size={18}/></button><button className="text-button" onClick={()=>browse('women')}>The edit <ArrowUpRight size={17}/></button></div>
          <div className="hero-index"><span>01</span><span className="hero-index-line"/> <span>COLLECTION / 2026</span></div>
        </div>
        <div className="hero-image"><img src="/images/hero.webp" alt="Two models wearing modern neutral fashion in an editorial studio" fetchPriority="high"/><div className="hero-photo-caption">AVATAR / MODERN ESSENTIALS</div><div className="editorial-tag"><span>THE COLLECTION</span><strong>Every day,<br/>your way.</strong><button aria-label="Explore all products" onClick={()=>browse()}><ArrowUpRight size={20}/></button></div></div>
      </section>

      <section className="trust-row" aria-label="Storefront features">
        <div><Shirt size={24}/><span><strong>Curated essentials</strong><small>Fashion for every style</small></span></div>
        <div><PackageCheck size={24}/><span><strong>Live inventory</strong><small>Size-wise stock from our API</small></span></div>
        <div><ShieldCheck size={24}/><span><strong>Learning storefront</strong><small>No real checkout or payment</small></span></div>
      </section>

      <section className="categories" aria-labelledby="categories-heading">
        <div className="section-header"><div><p className="eyebrow">FIND YOUR FIT</p><h2 id="categories-heading">Shop by <em>category.</em></h2></div><button className="text-button" onClick={()=>browse()}>View all <ArrowRight size={17}/></button></div>
        <div className="category-list">
          {categories.filter(c=>c.parent===null).map(c=><button key={c.id} className={`category-tile ${category===c.slug?'active-category':''}`} onClick={()=>browse(c.slug)}>
            <div className="category-circle">{categoryImages[c.slug] ? <img src={categoryImages[c.slug]} alt="" loading="lazy"/> : <Shirt size={36}/>}</div><div><strong>{c.name}</strong><small>Explore the collection</small></div><ArrowUpRight size={20}/>
          </button>)}
          {loading && <p role="status">Loading categories…</p>}
        </div>
      </section>

      <section ref={collection} className="catalog" id="collection" aria-labelledby="collection-heading">
        <div className="section-header"><div><p className="eyebrow">THE ATELIER / 01</p><h2 id="collection-heading">{wishlistOnly ? 'Your wishlist.' : <>New <em>arrivals.</em></>}</h2><p className="section-description">Fresh looks, effortless dressing. Your next everyday favourites.</p></div><span className="results-count">{loading ? 'Loading…' : `${filtered.length} styles`}</span></div>
        <div className="catalog-layout">
          <aside className="filters"><h3><SlidersHorizontal size={19}/> Filters</h3><div className="filter-group"><h4>Category</h4><button className={category==='all'?'active-filter':''} onClick={()=>{setCategory('all');setWishlistOnly(false)}}>All products <span>{products.length}</span></button>{categories.map(c=><button key={c.id} className={category===c.slug?'active-filter':''} onClick={()=>{setCategory(c.slug);setWishlistOnly(false)}}>{c.name}<span>{products.filter(p=>p.category.slug===c.slug).length}</span></button>)}</div><div className="filter-group"><h4>Availability</h4><label className="check-label"><input type="checkbox" checked={inStock} onChange={e=>setInStock(e.target.checked)}/> In stock only</label></div><button className="text-button reset-button" onClick={()=>{setCategory('all');setSearch('');setWishlistOnly(false);setInStock(false);setSort('featured')}}>Reset filters</button></aside>
          <div className="catalog-content">
            <label className="mobile-search"><Search size={17}/><input aria-label="Search products on mobile" placeholder="Search fashion" value={search} onChange={e=>setSearch(e.target.value)}/></label>
            <div className="catalog-toolbar"><label className="mobile-category-select">Category <select value={category} onChange={e=>setCategory(e.target.value)}><option value="all">All products</option>{categories.map(c=><option key={c.id} value={c.slug}>{c.name}</option>)}</select></label><span>{search ? `Search: “${search}”` : 'Discover your new favourites'}</span><label className="sort-label">Sort <select value={sort} onChange={e=>setSort(e.target.value as Sort)}><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select><ChevronDown size={13}/></label></div>
            {loading ? <div className="empty-state" role="status"><p>Loading our collection…</p></div> : error ? <div className="empty-state" role="alert"><h3>Our catalog is temporarily unavailable.</h3><p>Check that Django is running on localhost:8000. {error}</p><button className="dark-button" onClick={()=>setRefresh(x=>x+1)}>Retry</button></div> : filtered.length===0 ? <div className="empty-state"><h3>No matching styles found</h3><p>Try a different category or search.</p><button className="dark-button" onClick={()=>{setSearch('');setCategory('all');setWishlistOnly(false);setInStock(false)}}>Show all styles</button></div> : <div className="product-grid">{filtered.map(p=><ProductCard key={p.id} product={p} saved={saved.includes(p.id)} toggleSaved={()=>toggleSaved(p.id)} open={()=>setDetailId(p.id)}/>)}</div>}
          </div>
        </div>
      </section>

      <section className="editorial"><div className="editorial-image"><img src="/images/hero.webp" alt="AVATAR editorial collection" loading="lazy"/></div><div><p className="eyebrow">STYLE WITHOUT THE NOISE</p><h2>Simple pieces.<br/><em>Infinite possibilities.</em></h2><p>Designed around the essentials you reach for again and again.</p><button className="light-button" onClick={()=>browse()}>Discover AVATAR <ArrowRight size={17}/></button></div></section>
    </main>
    <footer className="site-footer"><div className="footer-content"><div><a href="#" className="wordmark footer-logo">AV<span>A</span>TAR.</a><p>Every day, your way.<br/>An independent full-stack learning project.</p></div><div><h3>Collections</h3><button onClick={()=>browse('men')}>Men</button><button onClick={()=>browse('women')}>Women</button><button onClick={()=>browse('kids')}>Kids</button></div><div><h3>Explore</h3><button onClick={()=>browse()}>New arrivals</button><button onClick={()=>{setWishlistOnly(true);setCategory('all');collection.current?.scrollIntoView({behavior:'smooth'})}}>Wishlist</button><button onClick={openBag}>Shopping bag</button></div><div><h3>About the project</h3><p>React · Django REST Framework<br/>Live catalog · Sandbox only</p><a href="https://github.com/Dhruv442/Avatar_fashion">View the source <ArrowUpRight size={15}/></a></div></div><div className="footer-bottom"><span>© 2026 AVATAR. Portfolio demonstration.</span><span>Made for learning, not real purchases.</span></div></footer>
    {accountOpen && <Modal label="AVATAR account" onClose={()=>setAccountOpen(false)}><AuthPanel user={user} onUser={setUser}/></Modal>}
    {detailId!==null && <ProductDetail key={detailId} id={detailId} onClose={()=>setDetailId(null)} onAdd={addBag}/>}
    {bagOpen && <Modal label="Shopping bag" onClose={()=>setBagOpen(false)}><div className="bag-content">
      <p className="eyebrow">YOUR AVATAR EDIT</p><h2>Shopping bag ({bagCount})</h2>
      {notice && <p className="bag-notice" role="status"><Check size={16}/>{notice}</p>}
      {cartError && <p className="auth-error" role="alert">{cartError}</p>}
      {!user ? <div className="empty-bag"><p>Sign in to save your shopping bag across visits.</p><button className="dark-button" onClick={()=>{setBagOpen(false);setAccountOpen(true)}}>Sign in</button></div> :
        cart.items.length===0 ? <p className="empty-bag">{cartBusy?'Loading bag…':'Your bag is empty. Explore the collection to choose a size.'}</p> :
        <><ul className="bag-lines">{cart.items.map(line=><li key={line.id}><ProductImage product={line.product}/><div>
        <strong>{line.product.name}</strong><p>{line.variant.color} / {line.variant.size} · Qty {line.quantity}</p>
        {!line.available && <p className="cart-unavailable">Stock changed; adjust quantity or remove this item.</p>}
        <div className="quantity-control">
          <button type="button" aria-label={`Decrease quantity of ${line.product.name}`} disabled={cartBusy || line.quantity<=1} onClick={()=>void cartAction(()=>updateCartQuantity(line.id,line.quantity-1),'Quantity updated.')}><Minus size={14}/></button>
          <span>{line.quantity}</span>
          <button type="button" aria-label={`Increase quantity of ${line.product.name}`} disabled={cartBusy || !line.available || line.quantity>=line.variant.stock || line.quantity>=100} onClick={()=>void cartAction(()=>updateCartQuantity(line.id,line.quantity+1),'Quantity updated.')}><Plus size={14}/></button>
          <button className="remove-button" disabled={cartBusy} onClick={()=>void cartAction(()=>removeCartItem(line.id),'Item removed.')}>Remove</button>
        </div></div><strong>{formatPrice(line.line_total)}</strong></li>)}</ul>
        <div className="subtotal"><span>Estimated subtotal</span><strong>{formatPrice(cart.subtotal)}</strong></div></>}
      <p className="demo-note">Your bag is saved to your account. Inventory is not reserved, and payment is not available yet.</p>
      <button className="dark-button" onClick={()=>setBagOpen(false)}>Continue shopping <ArrowRight size={17}/></button>
      </div></Modal>}

  </div>
}
