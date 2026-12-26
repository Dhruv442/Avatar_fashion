import { render, screen, fireEvent, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import type { Product, Category } from './api'
const men: Category = {id:1,name:'Men',slug:'men',parent:null}
const women: Category = {id:2,name:'Women',slug:'women',parent:null}
const tee: Product = { id:1,name:'Everyday Black Tee',slug:'everyday-black-tee',description:'Cotton tee', price:'799.00',category:men,variants:[{id:1,sku:'M',size:'M',color:'Black',stock:5,in_stock:true},{id:2,sku:'L',size:'L',color:'Black',stock:0,in_stock:false}]}
const shirt: Product = {id:2,name:'Linen Relaxed Shirt',slug:'linen-relaxed-shirt',description:'Linen shirt',price:'1299.00',category:women,variants:[{id:3,sku:'S',size:'S',color:'White',stock:3,in_stock:true}]}
const testUser={id:9,username:'test-shopper',email:'test@example.test'}
const emptyCart={items:[],item_count:0,subtotal:'0.00'}
const setup = (signedIn=false) => {
  let cart=emptyCart as {items:unknown[];item_count:number;subtotal:string}
  vi.stubGlobal('fetch', vi.fn(async (path:string, init?:RequestInit) => {
    if(path.includes('/auth/session/'))return {ok:true,json:async()=>({user:signedIn?testUser:null,csrfToken:'synthetic-test-token'})}
    if(path.includes('/api/cart/items/') && init?.method==='POST'){
      expect((init.headers as Record<string,string>)['X-CSRFToken']).toBe('synthetic-test-token')
      expect(JSON.parse(String(init.body))).toEqual({variant_id:1,quantity:1})
      cart={items:[{id:1,product:{id:1,name:tee.name,slug:tee.slug},variant:tee.variants[0],quantity:1,unit_price:'799.00',line_total:'799.00',available:true}],item_count:1,subtotal:'799.00'}
      return {ok:true,json:async()=>cart}
    }
    if(path==='/api/cart/')return {ok:true,json:async()=>cart}
    return {ok:true,json:async()=>path.includes('categories')?[men,women]:path.includes('/1/')?tee:[tee,shirt]}
  }))
  render(<App/>)
}
describe('AVATAR catalog',()=>{
  it('renders products from the API and filters by search',async()=>{
    setup()
    expect(await screen.findByRole('button',{name:'Everyday Black Tee'})).toBeInTheDocument()
    fireEvent.change(screen.getByRole('textbox',{name:'Search products'}),{target:{value:'linen'}})
    expect(screen.queryByRole('button',{name:'Everyday Black Tee'})).not.toBeInTheDocument()
    expect(screen.getByRole('button',{name:'Linen Relaxed Shirt'})).toBeInTheDocument()
  })
  it('disables out-of-stock variants and adds selected SKU to authenticated cart',async()=>{
    setup(true)
    await screen.findByRole('button',{name:'Account: test-shopper'})
    fireEvent.click(await screen.findByRole('button',{name:'View Everyday Black Tee'}))
    expect(await screen.findByRole('button',{name:'Black L out of stock'})).toBeDisabled()
    fireEvent.click(screen.getByRole('button',{name:'Black M'}))
    fireEvent.click(screen.getByRole('button',{name:'Add to bag'}))
    const bag=await screen.findByRole('dialog',{name:'Shopping bag'})
    expect(await within(bag).findByText('Shopping bag (1)')).toBeInTheDocument()
    expect(within(bag).getByText(/Black \/ M · Qty 1/)).toBeInTheDocument()
  })
  it('shows an actionable error if Django is unavailable',async()=>{
    vi.stubGlobal('fetch',vi.fn(async()=>({ok:false,status:503})))
    render(<App/>)
    expect(await screen.findByRole('alert')).toHaveTextContent('catalog is temporarily unavailable')
    expect(screen.getByRole('button',{name:'Retry'})).toBeInTheDocument()
  })
})

describe('AVATAR account UI',()=>{
  it('creates a session using CSRF header and displays the signed-in account',async()=>{
    let currentUser: {id:number;username:string;email:string} | null = null
    const mock=vi.fn(async (path:string, init?:RequestInit)=>{
      if(path.includes('/auth/register/')){
        expect((init?.headers as Record<string,string>)['X-CSRFToken']).toBe('synthetic-csrf')
        expect(init?.credentials).toBe('same-origin')
        const data=JSON.parse(String(init?.body))
        currentUser={id:9,username:data.username,email:data.email}
        return {ok:true,json:async()=>({user:currentUser,csrfToken:'rotated-token'})}
      }
      if(path.includes('/auth/session/'))return {ok:true,json:async()=>({user:currentUser,csrfToken:'synthetic-csrf'})}
      if(path==='/api/cart/')return {ok:true,json:async()=>emptyCart}
      return {ok:true,json:async()=>path.includes('categories')?[men,women]:[tee,shirt]}
    })
    vi.stubGlobal('fetch',mock)
    render(<App/>)
    fireEvent.click(screen.getByRole('button',{name:'Open account'}))
    const dialog=screen.getByRole('dialog',{name:'AVATAR account'})
    fireEvent.click(within(dialog).getByRole('button',{name:'Create account'}))
    fireEvent.change(within(dialog).getByLabelText('Username'),{target:{value:'test-shopper'}})
    fireEvent.change(within(dialog).getByLabelText('Email'),{target:{value:'demo@example.test'}})
    fireEvent.change(within(dialog).getByLabelText('Password',{exact:true}),{target:{value:'Demo-test-password123!'}})
    fireEvent.change(within(dialog).getByLabelText('Confirm password'),{target:{value:'Demo-test-password123!'}})
    fireEvent.click(within(dialog).getAllByRole('button',{name:'Create account'})[1])
    expect(await within(dialog).findByRole('heading',{name:'Hey, test-shopper.'})).toBeInTheDocument()
    expect(screen.getByRole('button',{name:'Account: test-shopper'})).toBeInTheDocument()
  })
})

describe('Guest cart',()=>{
  it('asks the guest to sign in rather than creating a local fake cart',async()=>{
    setup()
    fireEvent.click(await screen.findByRole('button',{name:'View Everyday Black Tee'}))
    fireEvent.click(await screen.findByRole('button',{name:'Black M'}))
    fireEvent.click(screen.getByRole('button',{name:'Add to bag'}))
    expect(await screen.findByRole('dialog',{name:'AVATAR account'})).toBeInTheDocument()
  })
})
