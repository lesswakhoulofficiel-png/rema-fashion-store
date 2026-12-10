import React, {useMemo, useState} from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';

const WA = '221779866311';
const starter = [
 {id:1,name:'Ensemble élégant',category:'Femme',price:25000,description:'Une silhouette chic pour vos sorties.',image:'https://images.unsplash.com/photo-153910'+'9136881-3be0616acf4b?auto=format&fit=crop&w=900&q=85',sizes:'S, M, L',stock:8},
 {id:2,name:'Sneakers urbaines',category:'Chaussures',price:30000,description:'Confort et style au quotidien.',image:'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85',sizes:'39, 40, 41, 42, 43',stock:6},
 {id:3,name:'Sac signature',category:'Accessoires',price:18000,description:'La touche finale de votre look.',image:'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85',sizes:'Unique',stock:5},
];
const money = n => new Intl.NumberFormat('fr-FR').format(Number(n)||0)+' FCFA';
function App(){
 const [products,setProducts]=useState(()=>JSON.parse(localStorage.getItem('rema-products')||'null')||starter);
 const [cart,setCart]=useState([]);
 const [category,setCategory]=useState('Tout');
 const [query,setQuery]=useState('');
 const [admin,setAdmin]=useState(false);
 const [form,setForm]=useState({name:'',category:'Femme',price:'',description:'',image:'',sizes:'',stock:''});
 const [customer,setCustomer]=useState({name:'',phone:'',address:''});
 const [notice,setNotice]=useState('');
 const [showCart,setShowCart]=useState(false);
 const save = p => {setProducts(p);localStorage.setItem('rema-products',JSON.stringify(p));};
 const categories=['Tout','Femme','Homme','Enfant','Chaussures','Accessoires'];
 const visible=useMemo(()=>products.filter(p=>(category==='Tout'||p.category===category)&&p.name.toLowerCase().includes(query.toLowerCase())),[products,category,query]);
 const add=(p)=>{setCart(c=>[...c,p]);setNotice('Article ajouté au panier');setTimeout(()=>setNotice(''),1800)};
 const total=cart.reduce((s,p)=>s+Number(p.price),0);
 const checkout=()=>{
  if(!cart.length)return;
  if(!customer.name||!customer.phone||!customer.address){setNotice('Complétez vos coordonnées et votre adresse.');return;}
  const lines=cart.map(p=>'- '+p.name+' : '+money(p.price)).join('%0A');
  const msg='Bonjour REMA FASHION STORE,%0AJe souhaite commander :%0A'+lines+'%0A%0ATotal : '+money(total)+'%0AClient : '+encodeURIComponent(customer.name)+'%0ATéléphone : '+encodeURIComponent(customer.phone)+'%0ALivraison : '+encodeURIComponent(customer.address)+'%0A%0AMerci de confirmer ma commande.';
  window.open('https://wa.me/'+WA+'?text='+msg,'_blank');
 };
 const addProduct=e=>{e.preventDefault();if(!form.name||!form.price)return;save([...products,{...form,id:Date.now(),price:Number(form.price),stock:Number(form.stock)||0,image:form.image||'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=85'}]);setForm({name:'',category:'Femme',price:'',description:'',image:'',sizes:'',stock:''});setNotice('Produit enregistré sur cet appareil.');};
 const remove=id=>save(products.filter(p=>p.id!==id));
 return <><header className="top"><a className="brand" href="#"><span>REMA</span><small>FASHION STORE</small></a><nav><a href="#collection">Collection</a><a href="#about">Notre univers</a></nav><div className="actions"><button className="admin-link" onClick={()=>setAdmin(!admin)}>{admin?'Boutique':'Administration'}</button><button className="cart" onClick={()=>setShowCart(!showCart)}>Panier ({cart.length})</button></div></header>
 <main><section className="hero"><div className="hero-copy"><p className="eyebrow">LE STYLE, À VOTRE IMAGE</p><h1>L’élégance<br/><em>sans compromis.</em></h1><p>Découvrez une sélection de vêtements, chaussures et accessoires pour toute la famille.</p><a className="gold-btn" href="#collection">Découvrir la collection</a></div><div className="hero-photo"><div className="hero-label">NOUVELLE<br/>COLLECTION <b>2026</b></div></div></section>
 {admin?<section className="admin-panel"><div className="section-head"><div><p className="eyebrow">ESPACE BOUTIQUE</p><h2>Gestion des produits</h2></div><span className="muted">Mode de démonstration</span></div><form className="product-form" onSubmit={addProduct}><input placeholder="Nom du produit" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/><select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{categories.slice(1).map(c=><option>{c}</option>)}</select><input type="number" placeholder="Prix en FCFA" value={form.price} onChange={e=>setForm({...form,price:e.target.value})} required/><input type="number" placeholder="Stock" value={form.stock} onChange={e=>setForm({...form,stock:e.target.value})}/><input placeholder="Tailles / pointures" value={form.sizes} onChange={e=>setForm({...form,sizes:e.target.value})}/><input placeholder="Lien de la photo (URL)" value={form.image} onChange={e=>setForm({...form,image:e.target.value})}/><textarea placeholder="Description" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/><button className="gold-btn">Ajouter le produit</button></form><div className="manage-list">{products.map(p=><div className="manage-row" key={p.id}><span>{p.name} · {money(p.price)}</span><button onClick={()=>remove(p.id)}>Supprimer</button></div>)}</div><p className="warning">Important : cette première version conserve les produits dans le navigateur utilisé pour l’administration. Une base de données sécurisée sera nécessaire avant une vraie exploitation multi-appareils.</p></section>:<section id="collection" className="collection"><div className="section-head"><div><p className="eyebrow">SÉLECTION REMA</p><h2>La collection</h2></div><input className="search" placeholder="Rechercher un article..." value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="filters">{categories.map(c=><button className={category===c?'selected':''} onClick={()=>setCategory(c)}>{c}</button>)}</div><div className="products">{visible.map(p=><article className="product" key={p.id}><div className="product-image"><img src={p.image} alt={p.name}/><button onClick={()=>add(p)}>Ajouter +</button></div><div className="product-info"><span>{p.category}</span><h3>{p.name}</h3><p>{p.description}</p><strong>{money(p.price)}</strong>{p.sizes&&<small>Tailles : {p.sizes}</small>}</div></article>)}</div>{!visible.length&&<p className="empty">Aucun produit dans cette catégorie pour le moment.</p>}</section>}
 <section id="about" className="about"><p className="eyebrow">REMA FASHION STORE</p><h2>Le détail fait<br/><em>la différence.</em></h2><p>Une boutique pensée pour révéler votre style, avec une expérience simple et un contact direct.</p></section>
 </main><footer><a className="brand" href="#"><span>REMA</span><small>FASHION STORE</small></a><p>© 2026 REMA FASHION STORE · Dakar, Sénégal</p><a href={'https://wa.me/'+WA} target="_blank">Nous contacter sur WhatsApp</a></footer>
 {showCart&&<div className="drawer-back" onClick={()=>setShowCart(false)}><aside className="drawer" onClick={e=>e.stopPropagation()}><button className="close" onClick={()=>setShowCart(false)}>×</button><p className="eyebrow">VOTRE SÉLECTION</p><h2>Mon panier</h2>{cart.map((p,i)=><div className="cart-row" key={i}><span>{p.name}</span><b>{money(p.price)}</b><button onClick={()=>setCart(c=>c.filter((_,j)=>j!==i))}>×</button></div>)}<div className="total"><span>Total</span><b>{money(total)}</b></div><h3>Livraison à Dakar</h3><input placeholder="Votre nom" value={customer.name} onChange={e=>setCustomer({...customer,name:e.target.value})}/><input placeholder="Téléphone" value={customer.phone} onChange={e=>setCustomer({...customer,phone:e.target.value})}/><textarea placeholder="Adresse de livraison à Dakar" value={customer.address} onChange={e=>setCustomer({...customer,address:e.target.value})}/><p className="muted">Paiement : Wave, Orange Money ou à la livraison (à confirmer lors de la commande).</p><button className="gold-btn full" onClick={checkout}>Commander sur WhatsApp</button></aside></div>}
 {notice&&<div className="toast">{notice}</div>}</>;
}
createRoot(document.getElementById('root')).render(<App/>);
