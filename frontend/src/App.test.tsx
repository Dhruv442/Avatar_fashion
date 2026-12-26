import { render, screen, fireEvent, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import type { Product, Category } from './api'
const men: Category = {id:1,name:'Men',slug:'men',parent:null}
const women: Category = {id:2,name:'Women',slug:'women',parent:null}
const tee: Product = { id:1,name:'Everyday Black Tee',slug:'everyday-black-tee',description:'Cotton tee', price:'799.00',category:men,variants:[{id:1,sku:'M',size:'M',color:'Black',stock:5,in_stock:true},{id:2,sku:'L',size:'L',color:'Black',stock:0,in_stock:false}]}
const shirt: Product = {id:2,name:'Linen Relaxed Shirt',slug:'linen-relaxed-shirt',description:'Linen shirt',price:'1299.00',category:women,variants:[{id:3,sku:'S',size:'S',color:'White',stock:3,in_stock:true}]}
const setup = () => {
  vi.stubGlobal('fetch', vi.fn(async (path:string) => ({ok:true,json:async()=>path.includes('categories')?[men,women]:path.includes('/1/')?tee:[tee,shirt]})))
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
  it('disables out-of-stock variants and allows a valid demo bag selection',async()=>{
    setup()
    fireEvent.click(await screen.findByRole('button',{name:'View Everyday Black Tee'}))
    expect(await screen.findByRole('button',{name:'Black L out of stock'})).toBeDisabled()
    fireEvent.click(screen.getByRole('button',{name:'Black M'}))
    fireEvent.click(screen.getByRole('button',{name:'Add to demo bag'}))
    const bag=screen.getByRole('dialog',{name:'Demo shopping bag'})
    expect(within(bag).getByText('Shopping bag (1)')).toBeInTheDocument()
    expect(within(bag).getByText(/Black \/ M · Qty 1/)).toBeInTheDocument()
  })
  it('shows an actionable error if Django is unavailable',async()=>{
    vi.stubGlobal('fetch',vi.fn(async()=>({ok:false,status:503})))
    render(<App/>)
    expect(await screen.findByRole('alert')).toHaveTextContent('catalog is temporarily unavailable')
    expect(screen.getByRole('button',{name:'Retry'})).toBeInTheDocument()
  })
})
