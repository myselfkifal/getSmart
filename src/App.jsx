import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Home, Search, ShoppingBag, User, Star, Plus, X, Heart, 
  ChevronRight, Settings, CreditCard, Package, LogOut, Mail, Lock, CheckCircle, Upload,
  AlertCircle, Truck, Clock, MapPin, MessageSquare, Send, Phone, PlayCircle,
  Share2, ZoomIn, Ruler, Eye, Bell, XCircle
} from 'lucide-react'

const API_URL = '/api'

// ── Toast Notification System ──
const Toast = ({ toasts, onDismiss }) => (
  <div style={{ position: 'fixed', top: '20px', left: '50%', transform: 'translateX(-50%)', zIndex: 9999, display: 'flex', flexDirection: 'column', gap: '8px', width: '90%', maxWidth: '400px', pointerEvents: 'none' }}>
    <AnimatePresence>
      {toasts.map(t => (
        <motion.div
          key={t.id}
          initial={{ opacity: 0, y: -30, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          style={{
            padding: '14px 18px',
            borderRadius: '16px',
            background: t.type === 'success' ? '#1a7d3f' : t.type === 'error' ? '#c0392b' : '#2563eb',
            color: 'white',
            fontSize: '14px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
            pointerEvents: 'auto',
            cursor: 'pointer'
          }}
          onClick={() => onDismiss(t.id)}
        >
          {t.type === 'success' ? <CheckCircle size={18} /> : t.type === 'error' ? <AlertCircle size={18} /> : <Package size={18} />}
          {t.message}
        </motion.div>
      ))}
    </AnimatePresence>
  </div>
)

const useToast = () => {
  const [toasts, setToasts] = useState([])
  const show = useCallback((message, type = 'success') => {
    const id = Date.now()
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000)
  }, [])
  const dismiss = useCallback((id) => setToasts(prev => prev.filter(t => t.id !== id)), [])
  return { toasts, show, dismiss }
}

// --- Expanded Mock Data ---
const PRODUCTS_DATA = [
  { id: 1, category: 'Men', name: 'Premium Tech Tee', price: 2499, oldPrice: 3999, image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=400', gallery: ['https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=600', 'https://images.unsplash.com/photo-1554568218-0f1715e72254?q=80&w=600'], discount: '20%' },
  { id: 2, category: 'Men', name: 'Cargo Pants', price: 4199, oldPrice: 5500, image: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?q=80&w=400', gallery: ['https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?q=80&w=600', 'https://images.unsplash.com/photo-1624371414361-e6e8ea30245a?q=80&w=600'], discount: '15%' },
  { id: 3, category: 'Women', name: 'Summer Floral Dress', price: 5499, oldPrice: 7500, image: 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?q=80&w=400', gallery: ['https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?q=80&w=600', 'https://images.unsplash.com/photo-1572804013307-a9a111da72f9?q=80&w=600'], discount: '10%' },
  { id: 4, category: 'Women', name: 'Silk Blouse', price: 3299, oldPrice: 4500, image: 'https://images.unsplash.com/photo-1551163943-3f6a855d1153?q=80&w=400', gallery: ['https://images.unsplash.com/photo-1551163943-3f6a855d1153?q=80&w=600', 'https://images.unsplash.com/photo-1564485377539-4af72d1f6a2f?q=80&w=600'], discount: '25%' },
  { id: 5, category: 'Kids', name: 'Cotton Hoodie', price: 1999, oldPrice: 2999, image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?q=80&w=400', gallery: ['https://images.unsplash.com/photo-1556821840-3a63f95609a7?q=80&w=600'], discount: '30%' },
  { id: 6, category: 'Kids', name: 'Denim Overalls', price: 2799, oldPrice: 3500, image: 'https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?q=80&w=400', gallery: ['https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?q=80&w=600'], discount: '5%' },
  { id: 7, category: 'Men', name: 'Tech Jacket', price: 8999, oldPrice: 12000, image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?q=80&w=400', gallery: ['https://images.unsplash.com/photo-1591047139829-d91aecb6caea?q=80&w=600', 'https://images.unsplash.com/photo-1551028719-00167b16eac5?q=80&w=600'], discount: '20%' },
  { id: 8, category: 'Men', name: 'Knit Sweater', price: 3299, oldPrice: 4500, image: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?q=80&w=400', gallery: ['https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?q=80&w=600', 'https://images.unsplash.com/photo-1611312449412-6cefac5dc3e4?q=80&w=600'], discount: '12%' },
]

const ProductCard = ({ product, isWishlisted, onToggleWishlist, onClick }) => {
  const outOfStock = product.stock !== undefined && product.stock <= 0
  return (
  <motion.div 
    whileHover={{ y: -12, scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, scale: 0.9 }}
    transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
    style={{
      background: 'var(--bg-surface)',
      borderRadius: 'var(--radius-md)',
      overflow: 'hidden',
      position: 'relative',
      boxShadow: '0 10px 30px rgba(0,0,0,0.05)',
      cursor: outOfStock ? 'default' : 'pointer',
      border: '1px solid rgba(0,0,0,0.03)',
      opacity: outOfStock ? 0.7 : 1
    }}
    onClick={() => !outOfStock && onClick()}
  >
    <motion.div 
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
      style={{ 
        position: 'absolute', 
        top: '12px', 
        left: '12px', 
        zIndex: 1, 
        background: outOfStock ? '#666' : 'var(--accent-gradient)', 
        color: 'white', 
        padding: '4px 10px', 
        borderRadius: '8px', 
        fontSize: '11px', 
        fontWeight: 700,
        boxShadow: outOfStock ? 'none' : '0 4px 10px rgba(0,122,255,0.3)'
      }}
    >
      {outOfStock ? 'Out of Stock' : `${product.discount} OFF`}
    </motion.div>
    <button 
      onClick={(e) => { e.stopPropagation(); onToggleWishlist(product); }}
      style={{ 
        position: 'absolute', 
        top: '12px', 
        right: '12px', 
        zIndex: 1, 
        background: 'rgba(255,255,255,0.9)', 
        backdropFilter: 'blur(10px)',
        border: 'none', 
        borderRadius: '50%', 
        width: '32px', 
        height: '32px', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        boxShadow: '0 4px 15px rgba(0,0,0,0.1)' 
      }}
    >
      <Heart size={16} color={isWishlisted ? 'var(--danger)' : '#333'} fill={isWishlisted ? 'var(--danger)' : 'none'} />
    </button>
    <div style={{ position: 'relative', overflow: 'hidden' }}>
      <motion.img 
        whileHover={{ scale: 1.1 }}
        transition={{ duration: 0.6 }}
        src={product.image} 
        alt={product.name} 
        style={{ width: '100%', aspectRatio: '4/5', objectFit: 'cover', filter: outOfStock ? 'grayscale(60%)' : 'none' }} 
      />
      {outOfStock && <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ background: 'rgba(0,0,0,0.7)', color: 'white', padding: '8px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: 700 }}>Sold Out</span></div>}
      <div style={{ padding: '14px' }}>
        <h3 style={{ fontSize: '14px', marginBottom: '8px', color: 'var(--text-primary)', fontWeight: 600, lineHeight: 1.2 }}>{product.name}</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--accent-primary)' }}>Rs. {product.price}</span>
          <span style={{ fontSize: '12px', textDecoration: 'line-through', color: 'var(--text-secondary)', opacity: 0.7 }}>Rs. {product.oldPrice}</span>
        </div>
      </div>
    </div>
  </motion.div>
  )
}

// --- Components ---

const LoginScreen = ({ onLogin, toast }) => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [mode, setMode] = useState('login') // 'login' or 'signup'
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    if (!email || !password || (mode === 'signup' && !name)) {
      return toast.show('Please fill all required fields', 'error')
    }
    
    setLoading(false)
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register'
      const body = mode === 'login' ? { email, password } : { name, email, password, phone }
      
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
      
      const data = await res.json()
      if (res.ok) {
        if (mode === 'signup') {
          toast.show('Account created! Please login.', 'success')
          setMode('login')
        } else {
          toast.show('Welcome back!', 'success')
          onLogin(data) // Pass { user, token }
        }
      } else {
        toast.show(data.error || 'Authentication failed', 'error')
      }
    } catch (err) {
      toast.show('Network error', 'error')
    }
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }} 
      animate={{ opacity: 1, y: 0 }} 
      style={{ 
        padding: '60px 24px', 
        textAlign: 'center',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        background: 'radial-gradient(circle at top right, #f0f7ff, var(--bg-primary))'
      }}
    >
      <div style={{ 
        width: '80px', 
        height: '80px', 
        background: 'var(--accent-gradient)', 
        borderRadius: '24px', 
        margin: '0 auto 30px', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        fontSize: '28px', 
        fontWeight: 800,
        color: 'white',
        boxShadow: '0 20px 40px rgba(0,122,255,0.2)',
        transform: 'rotate(-5deg)'
      }}>
        GS
      </div>
      
      <h2 style={{ fontSize: '26px', marginBottom: '8px', color: 'var(--text-primary)' }}>
        {mode === 'login' ? 'Welcome Back' : 'Create Account'}
      </h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px', fontSize: '14px' }}>
        {mode === 'login' ? 'Sign in to continue shopping' : 'Join the GetSmart community today'}
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {mode === 'signup' && (
          <div style={{ position: 'relative' }}>
            <input 
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name" 
              style={{ width: '100%', padding: '16px 20px 16px 50px', borderRadius: '16px', border: '1px solid rgba(0,0,0,0.08)', background: 'white', fontSize: '15px' }} 
            />
            <User size={18} style={{ position: 'absolute', left: '18px', top: '16px', color: 'var(--accent-primary)' }} />
          </div>
        )}
        <div style={{ position: 'relative' }}>
          <input 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Address" 
            style={{ width: '100%', padding: '16px 20px 16px 50px', borderRadius: '16px', border: '1px solid rgba(0,0,0,0.08)', background: 'white', fontSize: '15px' }} 
          />
          <Mail size={18} style={{ position: 'absolute', left: '18px', top: '16px', color: 'var(--accent-primary)' }} />
        </div>
        <div style={{ position: 'relative' }}>
          <input 
            type="password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password" 
            style={{ width: '100%', padding: '16px 20px 16px 50px', borderRadius: '16px', border: '1px solid rgba(0,0,0,0.08)', background: 'white', fontSize: '15px' }} 
          />
          <Lock size={18} style={{ position: 'absolute', left: '18px', top: '16px', color: 'var(--accent-primary)' }} />
        </div>
        
        {mode === 'signup' && (
          <div style={{ position: 'relative' }}>
            <input 
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone Number (Optional)" 
              style={{ width: '100%', padding: '16px 20px 16px 50px', borderRadius: '16px', border: '1px solid rgba(0,0,0,0.08)', background: 'white', fontSize: '15px' }} 
            />
            <Phone size={18} style={{ position: 'absolute', left: '18px', top: '16px', color: 'var(--accent-primary)' }} />
          </div>
        )}
        
        <button 
          className="btn-primary"
          onClick={handleSubmit}
          disabled={loading}
          style={{ width: '100%', marginTop: '10px', fontSize: '16px', height: '54px' }}
        >
          {loading ? 'Processing...' : (mode === 'login' ? 'Sign In' : 'Register Now')}
        </button>
        
        <button 
          onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
          style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '10px', background: 'none', border: 'none', cursor: 'pointer' }}
        >
          {mode === 'login' ? "Don't have an account? Sign Up" : 'Already have an account? Login'}
        </button>

        <div style={{ height: '1px', background: 'rgba(0,0,0,0.05)', margin: '20px 0' }} />
        
        <button 
          onClick={() => onLogin({ user: null, token: null })}
          style={{ color: 'var(--accent-primary)', fontSize: '15px', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer' }}
        >
          Continue as Guest
        </button>
      </div>
    </motion.div>
  )
}

const CountdownTimer = ({ endDate }) => {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hrs: 0, min: 0, sec: 0, totalSec: 0 })

  useEffect(() => {
    const target = endDate ? new Date(endDate).getTime() : new Date().getTime() + (5 * 24 * 3600 * 1000)
    const calc = () => {
      const now = new Date().getTime()
      const diff = target - now
      if (diff <= 0) {
        setTimeLeft({ days: 0, hrs: 0, min: 0, sec: 0, totalSec: 0 })
        return
      }
      const totalSec = Math.floor(diff / 1000)
      const days = Math.floor(diff / (1000 * 60 * 60 * 24))
      const hrs  = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
      const min  = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
      const sec  = Math.floor((diff % (1000 * 60)) / 1000)
      setTimeLeft({ days, hrs, min, sec, totalSec })
    }
    calc()
    const timer = setInterval(calc, 1000)
    return () => clearInterval(timer)
  }, [endDate])

  // Under 24 h → show HRS / MIN / SEC  |  Over 24 h → show DAYS / HRS / MIN
  const isNear   = timeLeft.days === 0          // < 24 hours left
  const isUrgent = isNear && timeLeft.hrs < 6   // < 6 hours — pulse red

  const segments = isNear
    ? [
        { val: String(timeLeft.hrs).padStart(2, '0'), label: 'HRS' },
        { val: String(timeLeft.min).padStart(2, '0'), label: 'MIN' },
        { val: String(timeLeft.sec).padStart(2, '0'), label: 'SEC' },
      ]
    : [
        { val: String(timeLeft.days).padStart(2, '0'), label: 'DAYS' },
        { val: String(timeLeft.hrs).padStart(2, '0'), label: 'HRS' },
        { val: String(timeLeft.min).padStart(2, '0'), label: 'MIN' },
      ]

  return (
    <div style={{ display: 'flex', gap: '8px', marginTop: '12px', alignItems: 'center' }}>
      {/* Label changes based on proximity */}
      <span style={{ fontSize: '10px', fontWeight: 700, color: 'rgba(255,255,255,0.7)', marginRight: '2px', letterSpacing: '0.5px' }}>
        {isUrgent ? '🔥 ENDS IN' : isNear ? '⏰ ENDS IN' : '📅 ENDS IN'}
      </span>
      {segments.map((t, i) => (
        <div key={i} style={{ textAlign: 'center' }}>
          <div style={{
            background: isUrgent ? 'rgba(255,59,48,0.35)' : 'rgba(255,255,255,0.2)',
            backdropFilter: 'blur(10px)',
            padding: '6px 8px',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 800,
            minWidth: '34px',
            color: 'white',
            border: isUrgent ? '1px solid rgba(255,59,48,0.5)' : '1px solid rgba(255,255,255,0.1)',
            animation: isUrgent ? 'pulse 1s ease-in-out infinite' : 'none'
          }}>
            {t.val}
          </div>
          <div style={{ fontSize: '8px', fontWeight: 700, marginTop: '4px', opacity: 0.8, color: 'white' }}>
            {t.label}
          </div>
        </div>
      ))}
    </div>
  )
}

const HomeView = ({ onProductSelect, onCategorySelect, onSearch, wishlist = [], onToggleWishlist, searchQuery = '', products = [], priceFilter, setPriceFilter, settings, recentlyViewed = [] }) => {
  // Top 3 sale products sorted by highest discount for the banner
  const bannerSaleProducts = [...products]
    .filter(p => p.discount)
    .sort((a, b) => {
      const pct = s => parseFloat(String(s.discount).replace('%', '')) || 0
      return pct(b) - pct(a)
    })
    .slice(0, 3)
  const maxDiscount = bannerSaleProducts.length > 0
    ? parseFloat(String(bannerSaleProducts[0].discount).replace('%', '')) || 0
    : 60

  return (
  <motion.div 
    initial={{ opacity: 0, x: 20 }} 
    animate={{ opacity: 1, x: 0 }} 
    exit={{ opacity: 0, x: -20 }}
    transition={{ duration: 0.5, ease: 'circOut' }}
    style={{ padding: '0 0 160px 0' }}
  >
    <div style={{ background: 'var(--accent-primary)', color: 'white', padding: '8px', textAlign: 'center', fontSize: '11px', fontWeight: 700, letterSpacing: '0.5px' }}>
      {settings?.promo_text || '🎉 FREE SHIPPING ON ALL ORDERS OVER RS. 5,000'}
    </div>
      <header style={{ 
        padding: '24px', 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        background: 'rgba(252, 252, 252, 0.8)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(0,0,0,0.05)'
      }}>
        <h1 style={{ fontSize: '22px', fontWeight: 800, background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>GetSmart</h1>
        <motion.div 
          initial={{ x: 100, y: -100, opacity: 0 }}
          animate={{ x: 0, y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 100, damping: 20, delay: 0.5 }}
          style={{ 
            position: 'absolute', 
            top: 0, 
            right: 0, 
            width: '100px',
            height: '100px',
            overflow: 'hidden',
            zIndex: 100,
            pointerEvents: 'none'
          }}
        >
          <div style={{
            position: 'absolute',
            top: '20px',
            right: '-30px',
            width: '140px',
            background: 'linear-gradient(45deg, #228b22, #32cd32)',
            color: 'white',
            textAlign: 'center',
            lineHeight: '30px',
            transform: 'rotate(45deg)',
            fontSize: '11px',
            fontWeight: 900,
            letterSpacing: '1.5px',
            boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
            textTransform: 'uppercase',
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
            Testing
          </div>
        </motion.div>
      </header>

      <div style={{ padding: '20px' }}>
        {/* ── Premium Flash Sale Banner ── */}
        <div style={{ 
          height: '230px', 
          borderRadius: '32px', 
          background: 'linear-gradient(135deg, #0d0d0d 0%, #1a1a2e 50%, #0d1b2a 100%)',
          position: 'relative',
          overflow: 'hidden',
          marginBottom: '40px',
          boxShadow: '0 24px 48px rgba(0,0,0,0.3)'
        }}>
          {/* Subtle radial glow behind products */}
          <div style={{
            position: 'absolute', top: 0, right: 0, width: '60%', height: '100%',
            background: 'radial-gradient(ellipse at 80% 50%, rgba(0,122,255,0.18) 0%, transparent 70%)',
            pointerEvents: 'none'
          }} />

          {/* Left — Text Content */}
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '52%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '24px 0 24px 24px', zIndex: 2 }}>
            {/* Flash Sale pill */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(0,122,255,0.9)', backdropFilter: 'blur(8px)', color: 'white', fontSize: '9px', fontWeight: 900, padding: '5px 10px', borderRadius: '20px', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px', width: 'fit-content' }}>
              <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: 'white', display: 'inline-block', animation: 'pulse 1.2s ease-in-out infinite' }} />
              Flash Sale
            </div>
            {/* Heading */}
            <div style={{ fontSize: '13px', fontWeight: 800, color: 'white', lineHeight: 1.2, marginBottom: '4px' }}>Exclusive</div>
            <div style={{ fontSize: '18px', fontWeight: 900, background: 'linear-gradient(90deg, #007aff, #00c6ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', lineHeight: 1.1, marginBottom: '2px' }}>Mid-Season</div>
            <div style={{ fontSize: '13px', fontWeight: 800, color: 'white', lineHeight: 1.2, marginBottom: '12px' }}>Collections</div>
            {/* Sale ends label */}
            <div style={{ fontSize: '9px', fontWeight: 700, color: 'rgba(255,255,255,0.6)', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '6px' }}>
              <span>📅</span> Sale ends in
            </div>
            <CountdownTimer endDate={settings?.flash_sale_end} />
          </div>

          {/* Right — Stacked product images */}
          <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '52%', zIndex: 2 }}>
            {bannerSaleProducts.length > 0 ? (
              <>
                {/* Back product (bottom layer) */}
                {bannerSaleProducts[2] && (
                  <motion.img
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 0.55, x: 0 }}
                    transition={{ delay: 0.5, duration: 0.6 }}
                    src={bannerSaleProducts[2].image}
                    alt=""
                    onClick={() => onProductSelect(bannerSaleProducts[2])}
                    style={{ position: 'absolute', right: '4px', top: '50%', transform: 'translateY(-55%) rotate(8deg)', width: '90px', height: '110px', objectFit: 'cover', borderRadius: '16px', cursor: 'pointer', boxShadow: '0 8px 20px rgba(0,0,0,0.4)' }}
                  />
                )}
                {/* Middle product */}
                {bannerSaleProducts[1] && (
                  <motion.img
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 0.75, x: 0 }}
                    transition={{ delay: 0.35, duration: 0.6 }}
                    src={bannerSaleProducts[1].image}
                    alt=""
                    onClick={() => onProductSelect(bannerSaleProducts[1])}
                    style={{ position: 'absolute', right: '52px', top: '50%', transform: 'translateY(-52%) rotate(-5deg)', width: '95px', height: '118px', objectFit: 'cover', borderRadius: '18px', cursor: 'pointer', boxShadow: '0 12px 28px rgba(0,0,0,0.5)' }}
                  />
                )}
                {/* Front main product (top layer) */}
                <motion.img
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.7, ease: [0.23,1,0.32,1] }}
                  src={bannerSaleProducts[0].image}
                  alt={bannerSaleProducts[0].name}
                  onClick={() => onProductSelect(bannerSaleProducts[0])}
                  style={{ position: 'absolute', right: '26px', top: '50%', transform: 'translateY(-50%)', width: '105px', height: '130px', objectFit: 'cover', borderRadius: '20px', cursor: 'pointer', boxShadow: '0 16px 36px rgba(0,0,0,0.6)', border: '2px solid rgba(255,255,255,0.1)' }}
                />
                {/* UP TO X% OFF circular badge */}
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.6, type: 'spring', stiffness: 200 }}
                  style={{
                    position: 'absolute', top: '14px', right: '12px',
                    width: '58px', height: '58px', borderRadius: '50%',
                    background: 'linear-gradient(135deg, #007aff, #00c6ff)',
                    display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center',
                    boxShadow: '0 6px 20px rgba(0,122,255,0.5)',
                    border: '2px solid rgba(255,255,255,0.25)',
                    cursor: 'pointer', zIndex: 10
                  }}
                >
                  <span style={{ fontSize: '7px', fontWeight: 700, color: 'rgba(255,255,255,0.85)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>UP TO</span>
                  <span style={{ fontSize: '17px', fontWeight: 900, color: 'white', lineHeight: 1 }}>{maxDiscount}%</span>
                  <span style={{ fontSize: '8px', fontWeight: 800, color: 'rgba(255,255,255,0.9)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>OFF</span>
                </motion.div>
              </>
            ) : (
              /* Fallback: generic background image when no sale products */
              <div style={{ 
                position: 'absolute', inset: 0,
                backgroundImage: 'url("https://images.unsplash.com/photo-1441984908747-d4121f2d5731?q=80&w=800")',
                backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.3
              }} />
            )}
          </div>

          {/* Dot indicators */}
          <div style={{ position: 'absolute', bottom: '12px', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '5px', zIndex: 3 }}>
            {[0,1,2].map(i => (
              <div key={i} style={{ width: i === 0 ? '18px' : '6px', height: '6px', borderRadius: '3px', background: i === 0 ? 'var(--accent-primary)' : 'rgba(255,255,255,0.3)', transition: 'all 0.3s' }} />
            ))}
          </div>
        </div>

      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: '12px',
        padding: '16px 20px', 
        background: 'white',
        borderRadius: 'var(--radius-md)',
        marginBottom: '32px',
        boxShadow: '0 4px 15px rgba(0,0,0,0.02)',
        border: '1px solid rgba(0,0,0,0.05)'
      }}>
        <Search size={20} color="var(--accent-primary)" />
        <input 
          type="text"
          placeholder="Search products..."
          value={searchQuery}
          onChange={(e) => onSearch(e.target.value)}
          style={{ 
            border: 'none', 
            background: 'none', 
            width: '100%', 
            fontSize: '15px', 
            fontWeight: 500,
            color: 'var(--text-primary)'
          }}
        />
        {searchQuery && (
          <X 
            size={18} 
            color="var(--text-secondary)" 
            style={{ cursor: 'pointer' }} 
            onClick={() => onSearch('')} 
          />
        )}
      </div>

      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '8px', marginBottom: '24px', msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
        {['All', 'Under Rs.3000', 'Sale', 'New'].map(filter => (
          <button 
            key={filter}
            onClick={() => setPriceFilter(filter === 'All' ? null : filter)}
            style={{ 
              padding: '8px 16px', 
              borderRadius: '20px', 
              background: priceFilter === filter || (!priceFilter && filter === 'All') ? 'var(--accent-primary)' : 'white', 
              color: priceFilter === filter || (!priceFilter && filter === 'All') ? 'white' : 'var(--text-primary)',
              border: '1px solid',
              borderColor: priceFilter === filter || (!priceFilter && filter === 'All') ? 'var(--accent-primary)' : 'rgba(0,0,0,0.05)', 
              fontWeight: 600, 
              fontSize: '13px', 
              whiteSpace: 'nowrap' 
            }}
          >
            {filter}
          </button>
        ))}
      </div>

      <div style={{ 
        background: 'linear-gradient(135deg, #fce4ec22, #e3f2fd33, #fff3e022)',
        borderRadius: '24px',
        padding: '24px 16px',
        marginBottom: '40px',
        border: '1px solid rgba(0,0,0,0.04)',
        boxShadow: '0 4px 20px rgba(0,0,0,0.02)'
      }}>
      <div style={{ display: 'flex', justifyContent: 'space-around', padding: '0 10px' }}>
        {['Women', 'Men', 'Kids'].map(cat => (
          <motion.div 
            key={cat} 
            whileTap={{ scale: 0.9 }}
            onClick={() => onCategorySelect(cat)} 
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', cursor: 'pointer' }}
          >
            <div style={{ 
              width: '72px', 
              height: '72px', 
              borderRadius: '50%', 
              background: cat === 'Women' ? 'linear-gradient(135deg, #fce4ec, #f8bbd0)' : cat === 'Men' ? 'linear-gradient(135deg, #e3f2fd, #bbdefb)' : 'linear-gradient(135deg, #fff3e0, #ffe0b2)',
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              boxShadow: '0 10px 25px rgba(0,0,0,0.08)',
              border: '2px solid rgba(255,255,255,0.8)'
            }}>
              {cat === 'Women' ? (
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#c2185b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/>
                  <path d="M12 10c-4 0-6 3-6 6h12c0-3-2-6-6-6z"/>
                  <path d="M9 22l3-6 3 6"/>
                  <line x1="12" y1="16" x2="12" y2="22"/>
                </svg>
              ) : cat === 'Men' ? (
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#1565c0" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/>
                  <rect x="7" y="12" width="10" height="10" rx="2"/>
                  <line x1="12" y1="12" x2="12" y2="16"/>
                  <path d="M9 12l3-2 3 2"/>
                </svg>
              ) : (
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#e65100" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2l2.4 4.8 5.6.8-4 3.8 1 5.6L12 14.6 6.8 17l1-5.6-4-3.8 5.6-.8z"/>
                  <circle cx="12" cy="20" r="2"/>
                </svg>
              )}
            </div>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{cat}</span>
          </motion.div>
        ))}
      </div>
      </div>

      <div className="section-title">{searchQuery || priceFilter ? 'Search Results' : 'Featured Products'}</div>
      <div className="product-grid">
        {products && products.length > 0 ? products.map(p => (
          <ProductCard 
            key={p.id} 
            product={p} 
            isWishlisted={wishlist.some(wp => wp.id === p.id)}
            onToggleWishlist={onToggleWishlist}
            onClick={() => onProductSelect(p)} 
          />
        )) : <p>Loading products...</p>}
      </div>

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <div style={{ marginBottom: '40px' }}>
          <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Eye size={16} color="var(--accent-primary)" /> Recently Viewed
          </div>
          <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', paddingBottom: '10px', padding: '0 0 10px 0' }} className="no-scrollbar">
            {recentlyViewed.slice(0, 8).map(p => (
              <div key={p.id} onClick={() => onProductSelect(p)} style={{ minWidth: '110px', cursor: 'pointer', flexShrink: 0 }}>
                <img src={p.image} style={{ width: '110px', height: '138px', objectFit: 'cover', borderRadius: '14px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} alt={p.name} />
                <div style={{ fontSize: '12px', fontWeight: 600, marginTop: '6px', color: 'var(--text-primary)', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '110px' }}>{p.name}</div>
                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--accent-primary)' }}>Rs. {p.price}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Newsletter Section */}
      <div style={{ 
        background: 'var(--bg-secondary)', 
        borderRadius: '32px', 
        padding: '32px 24px', 
        marginTop: '40px',
        marginBottom: '40px',
        textAlign: 'center',
        border: '1px solid rgba(0,0,0,0.03)'
      }}>
        <div style={{ width: '50px', height: '50px', background: 'rgba(0,122,255,0.1)', borderRadius: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
          <Mail size={24} color="var(--accent-primary)" />
        </div>
        <h3 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '8px' }}>Join the GetSmart Club</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px', lineHeight: '1.5' }}>Subscribe to get special offers, free giveaways, and once-in-a-lifetime deals.</p>
        <div style={{ position: 'relative' }}>
          <input 
            type="email" 
            placeholder="Enter your email" 
            style={{ width: '100%', padding: '16px 20px', borderRadius: '16px', border: '1px solid rgba(0,0,0,0.08)', background: 'white', fontSize: '14px' }}
          />
          <button style={{ position: 'absolute', right: '6px', top: '6px', bottom: '6px', background: 'var(--accent-primary)', color: 'white', border: 'none', borderRadius: '12px', padding: '0 16px', fontWeight: 700, fontSize: '13px' }}>
            Join
          </button>
        </div>
      </div>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid rgba(0,0,0,0.05)', paddingTop: '40px', paddingBottom: '40px', textAlign: 'center' }}>
        <div style={{ fontSize: '20px', fontWeight: 900, marginBottom: '16px', background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>GetSmart</div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginBottom: '24px' }}>
          {/* Social Icons Removed */}
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>© 2026 GetSmart Store. Built with ❤️ in Pakistan.</p>
      </footer>
    </div>
  </motion.div>
  )
}

const CategoryView = ({ name, products = [], onProductSelect, onBack, wishlist = [], onToggleWishlist, searchQuery = '', onSearch, sortOrder, setSortOrder, priceFilter, setPriceFilter }) => (
  <motion.div 
    initial={{ opacity: 0, x: 20 }} 
    animate={{ opacity: 1, x: 0 }} 
    exit={{ opacity: 0, x: -20 }}
    transition={{ duration: 0.5, ease: 'circOut' }}
    style={{ paddingBottom: '160px' }}
  >
    <header style={{ 
      padding: '20px 24px', 
      display: 'flex', 
      justifyContent: 'space-between', 
      alignItems: 'center',
      position: 'sticky',
      top: 0,
      zIndex: 50,
      background: 'rgba(252, 252, 252, 0.8)',
      backdropFilter: 'blur(20px)',
      borderBottom: '1px solid rgba(0,0,0,0.05)'
    }}>
      <button 
        onClick={onBack} 
        style={{ 
          width: '40px', 
          height: '40px', 
          borderRadius: '12px', 
          background: 'white', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
          border: '1px solid rgba(0,0,0,0.05)'
        }}
      >
        <ChevronRight size={20} style={{ transform: 'rotate(180deg)' }} />
      </button>
      <h1 style={{ fontSize: '20px', fontWeight: 700 }}>{name}</h1>
      <div style={{ width: '40px' }} />
    </header>

    <div style={{ padding: '20px' }}>
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: '12px',
        padding: '14px 18px', 
        background: 'white',
        borderRadius: 'var(--radius-md)',
        marginBottom: '24px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.02)',
        border: '1px solid rgba(0,0,0,0.05)'
      }}>
        <Search size={18} color="var(--accent-primary)" />
        <input 
          type="text"
          placeholder={`Search in ${name}...`}
          value={searchQuery}
          onChange={(e) => onSearch(e.target.value)}
          style={{ 
            border: 'none', 
            background: 'none', 
            width: '100%', 
            fontSize: '14px', 
            fontWeight: 500
          }}
        />
      </div>

      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', position: 'relative' }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <select 
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            style={{ 
              width: '100%',
              padding: '12px 30px 12px 12px', 
              background: 'white', 
              borderRadius: '12px', 
              fontSize: '13px', 
              fontWeight: 600, 
              border: '1px solid rgba(0,0,0,0.05)', 
              boxShadow: '0 4px 12px rgba(0,0,0,0.02)',
              appearance: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="default">Sort by: Default</option>
            <option value="low-to-high">Price: Low to High</option>
            <option value="high-to-low">Price: High to Low</option>
            <option value="newest">Newest First</option>
          </select>
          <div style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
            <ChevronRight size={14} style={{ transform: 'rotate(90deg)' }} />
          </div>
        </div>
        <button 
          onClick={() => {
            // Cycle through price filters or open a menu (simulated for now by cycling)
            const filters = ['All', 'Under Rs.3000', 'Sale', 'New'];
            const currentIndex = filters.indexOf(priceFilter || 'All');
            const nextIndex = (currentIndex + 1) % filters.length;
            setPriceFilter(filters[nextIndex] === 'All' ? null : filters[nextIndex]);
          }}
          style={{ 
            flex: 1, 
            padding: '12px', 
            background: priceFilter ? 'rgba(0,122,255,0.05)' : 'white', 
            borderRadius: '12px', 
            fontSize: '13px', 
            fontWeight: 600, 
            border: priceFilter ? '1px solid var(--accent-primary)' : '1px solid rgba(0,0,0,0.05)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            gap: '8px', 
            boxShadow: '0 4px 12px rgba(0,0,0,0.02)',
            color: priceFilter ? 'var(--accent-primary)' : 'inherit'
          }}
        >
          {priceFilter || 'Filters'} <Settings size={14} />
        </button>
      </div>

      <div className="product-grid">
        {products.length > 0 ? products.map(p => (
          <ProductCard 
            key={p.id} 
            product={p} 
            isWishlisted={wishlist.some(wp => wp.id === p.id)}
            onToggleWishlist={onToggleWishlist}
            onClick={() => onProductSelect(p)} 
          />
        )) : (
          <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '40px 0' }}>
            <p style={{ color: 'var(--text-secondary)' }}>No products found matching your search.</p>
          </div>
        )}
      </div>
    </div>
  </motion.div>
)

// ── Size Guide Modal ──
const SizeGuideModal = ({ onClose }) => {
  const sizes = [
    { size: 'XS', chest: '32–34"', waist: '26–28"', hip: '34–36"' },
    { size: 'S',  chest: '34–36"', waist: '28–30"', hip: '36–38"' },
    { size: 'M',  chest: '38–40"', waist: '32–34"', hip: '40–42"' },
    { size: 'L',  chest: '42–44"', waist: '36–38"', hip: '44–46"' },
    { size: 'XL', chest: '46–48"', waist: '40–42"', hip: '48–50"' },
    { size: 'XXL',chest: '50–52"', waist: '44–46"', hip: '52–54"' },
  ]
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 2000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', backdropFilter: 'blur(4px)' }}
    >
      <motion.div
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        onClick={e => e.stopPropagation()}
        style={{ background: 'white', borderRadius: '28px 28px 0 0', width: '100%', maxWidth: '480px', padding: '32px 24px 48px', maxHeight: '90vh', overflowY: 'auto' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Ruler size={22} color="var(--accent-primary)" />
            <h2 style={{ fontSize: '20px', fontWeight: 800 }}>Size Guide</h2>
          </div>
          <button onClick={onClose} style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={18} />
          </button>
        </div>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: 1.6 }}>
          All measurements are in inches. For the best fit, measure your body and compare with the chart below.
        </p>
        <div style={{ borderRadius: '16px', overflow: 'hidden', border: '1px solid rgba(0,0,0,0.07)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', background: 'var(--accent-primary)', color: 'white', padding: '12px 16px', fontWeight: 700, fontSize: '13px' }}>
            <span>Size</span><span>Chest</span><span>Waist</span><span>Hip</span>
          </div>
          {sizes.map((row, i) => (
            <div key={row.size} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', padding: '12px 16px', fontSize: '13px', background: i % 2 === 0 ? 'white' : '#f9f9f9', borderTop: '1px solid rgba(0,0,0,0.04)' }}>
              <span style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>{row.size}</span>
              <span>{row.chest}</span><span>{row.waist}</span><span>{row.hip}</span>
            </div>
          ))}
        </div>
        <div style={{ marginTop: '20px', padding: '16px', background: 'rgba(0,122,255,0.05)', borderRadius: '16px', fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          💡 <strong>Tip:</strong> If you're between sizes, we recommend sizing up for a more relaxed fit.
        </div>
      </motion.div>
    </motion.div>
  )
}

// ── Image Zoom Modal ──
const ImageZoomModal = ({ src, onClose }) => {
  const [scale, setScale] = useState(1)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const dragStart = useRef(null)
  const imgRef = useRef(null)

  const handleWheel = (e) => {
    e.preventDefault()
    setScale(s => Math.min(4, Math.max(1, s - e.deltaY * 0.005)))
  }
  const handleMouseDown = (e) => { dragStart.current = { x: e.clientX - pos.x, y: e.clientY - pos.y } }
  const handleMouseMove = (e) => {
    if (!dragStart.current) return
    setPos({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y })
  }
  const handleMouseUp = () => { dragStart.current = null }

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.95)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}
      onWheel={handleWheel}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <button onClick={onClose} style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 10, background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '50%', width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', cursor: 'pointer', backdropFilter: 'blur(10px)' }}>
        <X size={22} />
      </button>
      <div style={{ position: 'absolute', bottom: '24px', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '12px', zIndex: 10 }}>
        <button onClick={() => setScale(s => Math.max(1, s - 0.5))} style={{ padding: '8px 18px', borderRadius: '20px', background: 'rgba(255,255,255,0.2)', color: 'white', fontWeight: 700, border: 'none', backdropFilter: 'blur(10px)', cursor: 'pointer' }}>−</button>
        <span style={{ color: 'rgba(255,255,255,0.7)', lineHeight: '36px', fontSize: '13px' }}>{Math.round(scale * 100)}%</span>
        <button onClick={() => setScale(s => Math.min(4, s + 0.5))} style={{ padding: '8px 18px', borderRadius: '20px', background: 'rgba(255,255,255,0.2)', color: 'white', fontWeight: 700, border: 'none', backdropFilter: 'blur(10px)', cursor: 'pointer' }}>+</button>
      </div>
      <img
        ref={imgRef}
        src={src}
        alt="Zoomed"
        onMouseDown={handleMouseDown}
        style={{
          maxWidth: '100%', maxHeight: '100%',
          transform: `scale(${scale}) translate(${pos.x / scale}px, ${pos.y / scale}px)`,
          transition: dragStart.current ? 'none' : 'transform 0.2s ease',
          cursor: scale > 1 ? 'grab' : 'zoom-in',
          userSelect: 'none'
        }}
      />
    </motion.div>
  )
}

const ProductDetailView = ({ product, isWishlisted, onToggleWishlist, onBack, onAddToCart, wishlist = [], onProductSelect, productReviews = [], onAddReview, products = [], recentlyViewed = [], onShare }) => {
  const sizes = useMemo(() => {
    if (product.sizes && typeof product.sizes === 'string') {
      return product.sizes.split(',').map(s => s.trim()).filter(Boolean)
    }
    return ['S', 'M', 'L', 'XL'] // Default fallback
  }, [product.sizes])

  const [selectedSize, setSelectedSize] = useState(sizes[0] || 'M')
  const [activeImage, setActiveImage] = useState(0)
  const [note, setNote] = useState('')
  const [reviewText, setReviewText] = useState('')
  const [reviewRating, setReviewRating] = useState(5)
  const [zoomOpen, setZoomOpen] = useState(false)
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false)

  // Update selected size if product changes
  useEffect(() => {
    if (sizes.length > 0) setSelectedSize(sizes[0])
  }, [product.id, sizes])

  const relatedProducts = (products || []).filter(p => p.category === product?.category && p.id !== product?.id).slice(0, 4)

  const handleSubmitReview = () => {
    if (!reviewText.trim()) return
    onAddReview({
      user: 'You',
      rating: reviewRating,
      comment: reviewText,
      date: 'Just now'
    })
    setReviewText('')
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ paddingBottom: '160px' }} className="detail-layout">
      {/* Modals */}
      <AnimatePresence>
        {zoomOpen && <ImageZoomModal src={product.gallery?.[activeImage] || product.image} onClose={() => setZoomOpen(false)} />}
      </AnimatePresence>
      <AnimatePresence>
        {sizeGuideOpen && <SizeGuideModal onClose={() => setSizeGuideOpen(false)} />}
      </AnimatePresence>

      <div className="detail-image-section" style={{ position: 'relative' }}>
        <AnimatePresence mode="wait">
          <motion.img 
            key={activeImage}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            src={product.gallery?.[activeImage] || product.image} 
            style={{ width: '100%', aspectRatio: '1/1.1', objectFit: 'cover', borderRadius: '0 0 30px 30px', cursor: 'zoom-in' }} 
            alt={product.name}
            onClick={() => setZoomOpen(true)}
          />
        </AnimatePresence>
        {/* Zoom hint */}
        <div style={{ position: 'absolute', bottom: '55px', right: '16px', background: 'rgba(0,0,0,0.5)', color: 'white', borderRadius: '12px', padding: '6px 10px', fontSize: '11px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px', backdropFilter: 'blur(6px)', pointerEvents: 'none' }}>
          <ZoomIn size={12} /> Tap to zoom
        </div>
        
        {/* Image Dots */}
        {product.gallery && (
          <div style={{ position: 'absolute', bottom: '45px', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '8px', zIndex: 15 }}>
            {product.gallery.map((_, idx) => (
              <div 
                key={idx} 
                onClick={() => setActiveImage(idx)}
                style={{ 
                  width: activeImage === idx ? '24px' : '8px', 
                  height: '8px', 
                  borderRadius: '4px', 
                  background: activeImage === idx ? 'var(--accent-primary)' : 'rgba(255,255,255,0.5)',
                  transition: 'all 0.3s ease',
                  cursor: 'pointer'
                }} 
              />
            ))}
          </div>
        )}

        <div style={{ position: 'absolute', top: '20px', left: '20px', right: '20px', display: 'flex', justifyContent: 'space-between', zIndex: 10 }}>
          <button 
            onClick={onBack} 
            style={{ 
              width: '44px', 
              height: '44px', 
              borderRadius: '14px', 
              background: 'rgba(255,255,255,0.8)', 
              backdropFilter: 'blur(10px)',
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
            }}
          >
            <ChevronRight size={22} style={{ transform: 'rotate(180deg)' }} />
          </button>
          
          <button 
            onClick={() => onToggleWishlist(product)}
            style={{ 
              width: '44px', 
              height: '44px', 
              borderRadius: '14px', 
              background: 'rgba(255,255,255,0.8)', 
              backdropFilter: 'blur(10px)',
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
              color: isWishlisted ? 'var(--danger)' : '#000'
            }}
          >
            <Heart size={22} fill={isWishlisted ? 'var(--danger)' : 'none'} />
          </button>
          <button
            onClick={() => onShare(product)}
            style={{
              width: '44px', height: '44px', borderRadius: '14px',
              background: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(10px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 4px 15px rgba(0,0,0,0.1)', color: '#000'
            }}
          >
            <Share2 size={20} />
          </button>
        </div>
      </div>

      <div className="detail-info-section" style={{ 
        padding: '30px 24px', 
        background: 'var(--bg-primary)', 
        marginTop: '-30px', 
        borderRadius: '30px 30px 0 0',
        position: 'relative',
        zIndex: 20,
        boxShadow: '0 -20px 40px rgba(0,0,0,0.05)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
          <div>
            <span style={{ fontSize: '14px', color: 'var(--accent-primary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px' }}>{product.category} Collection</span>
            <h2 style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-primary)', marginTop: '4px' }}>{product.name}</h2>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--accent-primary)' }}>Rs. {product.price}</div>
            <div style={{ fontSize: '14px', textDecoration: 'line-through', color: 'var(--text-secondary)', opacity: 0.6 }}>Rs. {product.oldPrice}</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '32px' }}>
          {[1,2,3,4,5].map(i => <Star key={i} size={14} fill={i <= 4 ? '#FFD700' : 'none'} color="#FFD700" />)}
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)', marginLeft: '4px' }}>({productReviews.length} reviews)</span>
        </div>

        {/* Size Selector */}
        <div style={{ marginBottom: '32px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700 }}>Select Size</h3>
            <button onClick={() => setSizeGuideOpen(true)} style={{ fontSize: '13px', color: 'var(--accent-primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Ruler size={14} /> Size Guide
            </button>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            {sizes.map(size => (
              <motion.button 
                key={size} 
                whileTap={{ scale: 0.9 }}
                onClick={() => setSelectedSize(size)}
                style={{ 
                  width: '56px', 
                  height: '56px', 
                  borderRadius: '16px', 
                  border: selectedSize === size ? '2px solid var(--accent-primary)' : '1px solid rgba(0,0,0,0.08)',
                  background: selectedSize === size ? 'rgba(0,122,255,0.05)' : 'white',
                  fontWeight: 700,
                  color: selectedSize === size ? 'var(--accent-primary)' : 'var(--text-primary)',
                  boxShadow: selectedSize === size ? '0 8px 20px rgba(0,122,255,0.1)' : '0 4px 10px rgba(0,0,0,0.02)'
                }}
              >
                {size}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Product Note */}
        <div style={{ marginBottom: '32px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px' }}>Add a Note</h3>
          <textarea 
            placeholder="Any special instructions for this item?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            style={{ 
              width: '100%', 
              height: '100px', 
              padding: '16px', 
              borderRadius: '20px', 
              border: '1px solid rgba(0,0,0,0.08)', 
              fontSize: '15px', 
              background: '#f9f9f9',
              resize: 'none'
            }}
          />
        </div>

        <button 
          className="btn-primary"
          onClick={() => onAddToCart({ ...product, selectedSize, note })} 
          style={{ width: '100%', padding: '20px', fontSize: '18px', marginBottom: '40px' }}
        >
          Add to Cart
        </button>

        {/* Product Walkthrough Video */}
        {product.video_url && (
          <div style={{ marginBottom: '40px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <PlayCircle size={20} color="var(--accent-primary)" /> Product Walkthrough
            </h3>
            <div style={{ 
              width: '100%', 
              borderRadius: '24px', 
              overflow: 'hidden', 
              aspectRatio: '16/9', 
              background: '#000',
              boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
            }}>
              {product.video_url.includes('youtube.com') || product.video_url.includes('youtu.be') ? (
                <iframe 
                  width="100%" 
                  height="100%" 
                  src={product.video_url.replace('watch?v=', 'embed/')} 
                  frameBorder="0" 
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                  allowFullScreen
                ></iframe>
              ) : (
                <video width="100%" height="100%" controls style={{ objectFit: 'cover' }}>
                  <source src={product.video_url} type="video/mp4" />
                  Your browser does not support the video tag.
                </video>
              )}
            </div>
          </div>
        )}

        {/* Reviews Section */}
        <div style={{ marginBottom: '40px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '20px' }}>Customer Reviews</h3>
          
          {/* Add Review Form */}
          <div style={{ background: 'white', padding: '20px', borderRadius: '20px', border: '1px solid rgba(0,0,0,0.05)', marginBottom: '24px' }}>
            <div style={{ display: 'flex', gap: '4px', marginBottom: '12px' }}>
              {[1,2,3,4,5].map(i => (
                <Star 
                  key={i} 
                  size={20} 
                  fill={i <= reviewRating ? '#FFD700' : 'none'} 
                  color="#FFD700" 
                  style={{ cursor: 'pointer' }}
                  onClick={() => setReviewRating(i)}
                />
              ))}
            </div>
            <textarea 
              placeholder="Write your experience..."
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              style={{ width: '100%', height: '80px', border: 'none', background: '#fcfcfc', borderRadius: '12px', padding: '12px', fontSize: '14px', marginBottom: '12px', resize: 'none' }}
            />
            <button 
              onClick={handleSubmitReview}
              style={{ padding: '10px 20px', background: 'var(--accent-primary)', color: 'white', borderRadius: '12px', fontWeight: 700, fontSize: '13px' }}
            >
              Post Review
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {productReviews.length > 0 ? productReviews.map((r, i) => (
              <div key={i} style={{ borderBottom: '1px solid rgba(0,0,0,0.05)', paddingBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ fontWeight: 700, fontSize: '15px' }}>{r.user}</span>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{r.date}</span>
                </div>
                <div style={{ display: 'flex', gap: '2px', marginBottom: '8px' }}>
                  {[1,2,3,4,5].map(star => <Star key={star} size={12} fill={star <= r.rating ? '#FFD700' : 'none'} color="#FFD700" />)}
                </div>
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>{r.comment}</p>
              </div>
            )) : <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '14px' }}>No reviews yet. Be the first to review!</p>}
          </div>
        </div>

        {/* Recently Viewed */}
        {recentlyViewed.filter(p => p.id !== product.id).length > 0 && (
          <div style={{ marginBottom: '40px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Eye size={18} color="var(--accent-primary)" /> Recently Viewed
            </h3>
            <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', paddingBottom: '10px' }} className="no-scrollbar">
              {recentlyViewed.filter(p => p.id !== product.id).slice(0, 6).map(rp => (
                <div key={rp.id} onClick={() => { onProductSelect(rp); setActiveImage(0) }} style={{ minWidth: '120px', cursor: 'pointer' }}>
                  <img src={rp.image} style={{ width: '120px', height: '150px', objectFit: 'cover', borderRadius: '14px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} alt={rp.name} />
                  <div style={{ fontSize: '12px', fontWeight: 600, marginTop: '6px', color: 'var(--text-primary)', lineHeight: 1.2 }}>{rp.name}</div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--accent-primary)' }}>Rs. {rp.price}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Related Products */}
        <div style={{ marginBottom: '40px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '20px' }}>You Might Also Like</h3>
          <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', paddingBottom: '10px' }} className="no-scrollbar">
            {relatedProducts.map(rp => (
              <div 
                key={rp.id} 
                onClick={() => { onProductSelect(rp); setActiveImage(0); }}
                style={{ minWidth: '140px', cursor: 'pointer' }}
              >
                <img src={rp.image} style={{ width: '140px', height: '170px', objectFit: 'cover', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }} alt={rp.name} />
                <div style={{ fontSize: '13px', fontWeight: 600, marginTop: '8px', color: 'var(--text-primary)' }}>{rp.name}</div>
                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent-primary)' }}>Rs. {rp.price}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Specifications */}
        <div style={{ marginBottom: '40px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px' }}>Specifications</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {['Export Quality', 'Smart Fit', 'Machine Wash', 'Breathable'].map(item => (
              <div key={item} style={{ padding: '14px', background: 'white', borderRadius: '16px', border: '1px solid rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', fontWeight: 500 }}>
                <CheckCircle size={16} color="var(--success)" /> {item}
              </div>
            ))}
          </div>
        </div>

      </div>
    </motion.div>
  )
}

const WishlistView = ({ wishlist, onProductSelect, onRemove }) => (
  <motion.div 
    initial={{ opacity: 0, x: 20 }} 
    animate={{ opacity: 1, x: 0 }} 
    exit={{ opacity: 0, x: -20 }}
    transition={{ duration: 0.5, ease: 'circOut' }}
    style={{ padding: '0 0 160px 0' }}
  >
    <header style={{ 
      padding: '24px', 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center',
      position: 'sticky',
      top: 0,
      zIndex: 50,
      background: 'rgba(252, 252, 252, 0.8)',
      backdropFilter: 'blur(20px)',
      borderBottom: '1px solid rgba(0,0,0,0.05)'
    }}>
      <h1 style={{ fontSize: '20px', fontWeight: 700 }}>My Wishlist</h1>
    </header>

    <div style={{ padding: '24px' }}>
      {wishlist.length === 0 ? (
        <div style={{ 
          textAlign: 'center', 
          padding: '60px 24px', 
          background: 'white', 
          borderRadius: '32px', 
          border: '2px dashed rgba(0,0,0,0.05)',
          marginTop: '40px'
        }}>
          <div style={{ 
            width: '80px', 
            height: '80px', 
            background: 'rgba(0,122,255,0.05)', 
            borderRadius: '50%', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            margin: '0 auto 24px' 
          }}>
            <Heart size={40} color="var(--accent-primary)" opacity={0.3} />
          </div>
          <h3 style={{ fontSize: '20px', marginBottom: '8px' }}>Your wishlist is empty</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '15px', lineHeight: '1.5' }}>
            Explore our collections and save your favorite items for later!
          </p>
        </div>
      ) : (
        <div className="product-grid">
          {wishlist.map(p => (
            <ProductCard 
              key={p.id} 
              product={p} 
              isWishlisted={true}
              onToggleWishlist={() => onRemove(p.id)}
              onClick={() => onProductSelect(p)} 
            />
          ))}
        </div>
      )}
    </div>
  </motion.div>
)

const CartView = ({ cart, onUpdateQuantity, onRemove, onCheckout }) => {
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  const shipping = subtotal > 0 ? 250 : 0
  const total = subtotal + shipping

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ padding: '0 0 160px 0' }}>
      <header style={{ 
        padding: '24px', 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        background: 'rgba(252, 252, 252, 0.8)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(0,0,0,0.05)'
      }}>
        <h1 style={{ fontSize: '20px', fontWeight: 700 }}>My Cart</h1>
      </header>

      <div className="responsive-container" style={{ padding: '24px' }}>
        {cart.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 24px', background: 'white', borderRadius: '32px', border: '2px dashed rgba(0,0,0,0.05)', marginTop: '40px' }}>
            <ShoppingBag size={48} color="var(--accent-primary)" opacity={0.3} style={{ marginBottom: '20px' }} />
            <h3 style={{ fontSize: '20px', marginBottom: '8px' }}>Your cart is empty</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '30px' }}>Looks like you haven't added anything yet.</p>
            <button className="btn-primary" onClick={() => window.location.reload()}>Start Shopping</button>
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '32px' }}>
              {cart.map((item, idx) => (
                <motion.div 
                  key={`${item.id}-${item.selectedSize}`} 
                  layout
                  style={{ 
                    display: 'flex', 
                    gap: '16px', 
                    background: 'white', 
                    padding: '16px', 
                    borderRadius: '20px', 
                    boxShadow: 'var(--card-shadow)',
                    border: '1px solid rgba(0,0,0,0.02)'
                  }}
                >
                  <img src={item.image} style={{ width: '80px', height: '100px', objectFit: 'cover', borderRadius: '14px' }} alt="item" />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <h4 style={{ fontSize: '15px', fontWeight: 700 }}>{item.name}</h4>
                        <button onClick={() => onRemove(item.id, item.selectedSize)} style={{ color: 'var(--danger)', padding: '8px', background: 'none', border: 'none' }}><X size={18} /></button>
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--accent-primary)', fontWeight: 700, marginTop: '2px' }}>Size: {item.selectedSize}</div>
                    </div>
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 800, fontSize: '16px' }}>Rs. {item.price}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--bg-secondary)', padding: '4px', borderRadius: '12px' }}>
                        <button 
                          onClick={() => onUpdateQuantity(item.id, item.selectedSize, -1)}
                          style={{ width: '28px', height: '28px', background: 'white', border: 'none', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 5px rgba(0,0,0,0.05)', cursor: 'pointer' }}
                        >-</button>
                        <span style={{ fontWeight: 700, fontSize: '14px', minWidth: '20px', textAlign: 'center' }}>{item.quantity}</span>
                        <button 
                          onClick={() => onUpdateQuantity(item.id, item.selectedSize, 1)}
                          style={{ width: '28px', height: '28px', background: 'white', border: 'none', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 5px rgba(0,0,0,0.05)', cursor: 'pointer' }}
                        >+</button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            <div style={{ background: 'var(--bg-secondary)', padding: '24px', borderRadius: '24px', marginBottom: '32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Subtotal</span>
                <span style={{ fontWeight: 700 }}>Rs. {subtotal}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Shipping</span>
                <span style={{ fontWeight: 700 }}>Rs. {shipping}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(0,0,0,0.05)', paddingTop: '16px' }}>
                <span style={{ fontSize: '18px', fontWeight: 700 }}>Total Amount</span>
                <span style={{ fontSize: '22px', fontWeight: 800, color: 'var(--accent-primary)' }}>Rs. {total}</span>
              </div>
            </div>

            <button className="btn-primary" onClick={onCheckout} style={{ width: '100%', padding: '20px', fontSize: '18px' }}>
              Proceed to Checkout
            </button>
          </>
        )}
      </div>
    </motion.div>
  )
}

const CheckoutView = ({ cart, shippingInfo, setShippingInfo, onContinue }) => {
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  const shipping = subtotal > 0 ? 250 : 0
  const total = subtotal + shipping

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }} 
      animate={{ opacity: 1, x: 0 }} 
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.5, ease: 'circOut' }}
      style={{ padding: '0 0 160px 0' }}
    >
      <header style={{ 
        padding: '24px', 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        background: 'rgba(252, 252, 252, 0.8)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(0,0,0,0.05)'
      }}>
        <h1 style={{ fontSize: '20px', fontWeight: 700 }}>Checkout</h1>
      </header>

      <div className="responsive-container" style={{ padding: '24px' }}>
        {/* Delivery Details */}
        <div style={{ background: 'white', padding: '24px', marginBottom: '24px', borderRadius: '24px', boxShadow: 'var(--card-shadow)', border: '1px solid rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
            <div style={{ width: '32px', height: '32px', background: 'rgba(0,122,255,0.1)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Package size={18} color="var(--accent-primary)" />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: 700 }}>Delivery Details</h3>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <input 
              placeholder="Full Name"
              value={shippingInfo.name}
              onChange={(e) => setShippingInfo({...shippingInfo, name: e.target.value})}
              style={{ width: '100%', padding: '16px', borderRadius: '14px', border: '1px solid rgba(0,0,0,0.08)', fontSize: '15px', background: '#fcfcfc' }}
            />
            <input 
              placeholder="Email Address"
              type="email"
              value={shippingInfo.email}
              onChange={(e) => setShippingInfo({...shippingInfo, email: e.target.value})}
              style={{ width: '100%', padding: '16px', borderRadius: '14px', border: '1px solid rgba(0,0,0,0.08)', fontSize: '15px', background: '#fcfcfc' }}
            />
            <input 
              placeholder="Phone Number"
              type="tel"
              value={shippingInfo.phone || ''}
              onChange={(e) => setShippingInfo({...shippingInfo, phone: e.target.value})}
              style={{ width: '100%', padding: '16px', borderRadius: '14px', border: '1px solid rgba(0,0,0,0.08)', fontSize: '15px', background: '#fcfcfc' }}
            />
            <textarea 
              placeholder="Shipping Address"
              value={shippingInfo.address}
              onChange={(e) => setShippingInfo({...shippingInfo, address: e.target.value})}
              style={{ width: '100%', height: '80px', padding: '16px', borderRadius: '14px', border: '1px solid rgba(0,0,0,0.08)', fontSize: '15px', background: '#fcfcfc', resize: 'none' }}
            />
            
            <div style={{ height: '1px', background: 'rgba(0,0,0,0.05)', margin: '8px 0' }} />
            <h4 style={{ fontSize: '15px', fontWeight: 600 }}>Payment Method</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[
                { id: 'Easypaisa', icon: Phone, label: 'Easypaisa / JazzCash' },
                { id: 'Bank Transfer', icon: Home, label: 'Direct Bank Transfer' },
                { id: 'COD', icon: Package, label: 'Cash on Delivery (COD)' }
              ].map(method => (
                <button 
                  key={method.id}
                  onClick={() => setShippingInfo({ ...shippingInfo, paymentMethod: method.id })}
                  style={{ 
                    display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', 
                    borderRadius: '14px', border: shippingInfo.paymentMethod === method.id ? '2px solid var(--accent-primary)' : '1px solid rgba(0,0,0,0.08)',
                    background: shippingInfo.paymentMethod === method.id ? 'rgba(0,122,255,0.05)' : '#fcfcfc',
                    width: '100%', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left'
                  }}
                >
                  <method.icon size={20} color={shippingInfo.paymentMethod === method.id ? 'var(--accent-primary)' : '#666'} />
                  <span style={{ fontWeight: 600, fontSize: '14px', color: shippingInfo.paymentMethod === method.id ? 'var(--text-primary)' : '#444' }}>{method.label}</span>
                  {shippingInfo.paymentMethod === method.id && <div style={{ marginLeft: 'auto', width: '20px', height: '20px', borderRadius: '50%', background: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><CheckCircle size={12} color="white" /></div>}
                </button>
              ))}
            </div>

            {shippingInfo.paymentMethod === 'Easypaisa' && (
              <div style={{ padding: '16px', background: 'rgba(52,199,89,0.05)', borderRadius: '12px', border: '1px solid rgba(52,199,89,0.1)', fontSize: '13px' }}>
                <p style={{ color: 'var(--success)', fontWeight: 600 }}>Instructions:</p>
                <p style={{ color: '#666', marginTop: '4px' }}>Please send payment to <strong>0300-1234567</strong> and enter Transaction ID in notes.</p>
              </div>
            )}
            {shippingInfo.paymentMethod === 'Bank Transfer' && (
              <div style={{ padding: '16px', background: 'rgba(59,130,246,0.05)', borderRadius: '12px', border: '1px solid rgba(59,130,246,0.1)', fontSize: '13px' }}>
                <p style={{ color: '#3b82f6', fontWeight: 600 }}>Bank Account Details:</p>
                <p style={{ color: '#666', marginTop: '4px' }}>Meezan Bank: <strong>0123-4567-8901</strong><br/>Account Title: GetSmart Store</p>
              </div>
            )}
          </div>
        </div>

        {/* Order Summary */}
        <div style={{ background: 'white', padding: '24px', marginBottom: '24px', borderRadius: '24px', boxShadow: 'var(--card-shadow)', border: '1px solid rgba(0,0,0,0.03)' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '20px' }}>Order Summary</h3>
          {cart.length === 0 ? <p style={{ color: 'var(--text-secondary)' }}>Your cart is empty.</p> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {cart.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '16px', borderBottom: '1px solid rgba(0,0,0,0.05)', paddingBottom: '20px' }}>
                  <img src={item.image} style={{ width: '60px', height: '75px', objectFit: 'cover', borderRadius: '12px' }} alt="item" />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)' }}>{item.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--accent-primary)', fontWeight: 700, margin: '4px 0' }}>Size: {item.selectedSize}</div>
                    <div style={{ fontWeight: 800, fontSize: '15px' }}>Rs. {item.price}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Total Calculation */}
        <div style={{ background: 'var(--bg-secondary)', padding: '24px', borderRadius: '24px', marginBottom: '32px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '15px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Subtotal</span>
            <span style={{ fontWeight: 600 }}>Rs. {subtotal}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', fontSize: '15px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Shipping</span>
            <span style={{ fontWeight: 600 }}>Rs. {shipping}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(0,0,0,0.05)', paddingTop: '16px' }}>
            <span style={{ fontSize: '18px', fontWeight: 700 }}>Total</span>
            <span style={{ fontSize: '20px', fontWeight: 800, color: 'var(--accent-primary)' }}>Rs. {total}</span>
          </div>
        </div>

        <button 
          className="btn-primary"
          disabled={cart.length === 0 || !shippingInfo.name || !shippingInfo.address || !shippingInfo.phone} 
          onClick={() => onContinue({ total, subtotal, shipping, payment_method: shippingInfo.paymentMethod })} 
          style={{ width: '100%', opacity: (cart.length > 0 && shippingInfo.name && shippingInfo.address && shippingInfo.phone) ? 1 : 0.5 }}
        >
          Complete Purchase
        </button>
      </div>
    </motion.div>
  )
}

const ConfirmedView = ({ orderDetails, shippingInfo, onContinueShopping, onTrackOrder }) => (
  <motion.div 
    initial={{ opacity: 0, scale: 0.9, y: 20 }} 
    animate={{ opacity: 1, scale: 1, y: 0 }} 
    exit={{ opacity: 0, scale: 0.9 }}
    transition={{ duration: 0.5, type: 'spring', damping: 20 }}
    style={{ padding: '40px 24px', textAlign: 'center' }}
  >
    <div className="responsive-container">
      <div style={{ 
        width: '100px', 
        height: '100px', 
        background: 'var(--success)', 
        borderRadius: '50%', 
        margin: '0 auto 32px', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        boxShadow: '0 15px 30px rgba(52,199,89,0.2)',
        color: 'white'
      }}>
        <CheckCircle size={50} />
      </div>
      
      <h1 style={{ fontSize: '28px', marginBottom: '12px' }}>Order Placed!</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '40px', lineHeight: '1.6' }}>
        Thank you for shopping with GetSmart{shippingInfo.name ? `, ${shippingInfo.name.split(' ')[0]}` : ''}! Your order is being processed.
      </p>
      
      <div style={{ background: 'white', padding: '24px', borderRadius: '24px', textAlign: 'left', boxShadow: 'var(--card-shadow)', border: '1px solid rgba(0,0,0,0.03)', marginBottom: '40px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
          <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 500 }}>Order ID</span>
          <span style={{ fontWeight: 700 }}>#GS-{String(orderDetails?.order_id || '').padStart(3, '0')}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
          <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 500 }}>Status</span>
          <span style={{ color: '#f59e0b', fontWeight: 700 }}>Processing</span>
        </div>
        <div style={{ height: '1px', background: 'rgba(0,0,0,0.05)', marginBottom: '20px' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '16px', fontWeight: 600 }}>Total Paid</span>
          <span style={{ fontSize: '18px', fontWeight: 800, color: 'var(--accent-primary)' }}>Rs. {Number(orderDetails?.total || 0).toLocaleString()}</span>
        </div>
      </div>

      <button className="btn-primary" onClick={onTrackOrder} style={{ width: '100%', padding: '18px', marginBottom: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
        <Truck size={20} /> Track My Order
      </button>
      <button onClick={onContinueShopping} style={{ width: '100%', padding: '16px', background: 'rgba(0,122,255,0.05)', color: 'var(--accent-primary)', borderRadius: '16px', fontSize: '16px', fontWeight: 700, border: 'none', cursor: 'pointer' }}>
        Continue Shopping
      </button>
    </div>
  </motion.div>
)

const BOT_MESSAGES = [
  { delay: 600,  text: "👋 Hello! Welcome to GetSmart Support. How can I help you today?" },
  { delay: 1800, text: "We're here to assist with orders, returns, sizing, and anything else you need 😊" },
  { delay: 3200, text: "Feel free to ask your question below, or pick one of the quick options:" },
]

const QUICK_REPLIES = [
  "Track my order 📦",
  "Return / Exchange 🔄",
  "Sizing help 📏",
  "Payment issue 💳",
]

const ChatOverlay = ({ isOpen, onClose, user, messages, onSendMessage }) => {
  const [input, setInput] = useState('')
  const [localMessages, setLocalMessages] = useState([])
  const [isTyping, setIsTyping] = useState(false)
  const [greetingDone, setGreetingDone] = useState(false)
  const scrollRef = React.useRef(null)

  // Auto-scroll whenever messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [localMessages, isTyping, isOpen])

  // Show greeting messages sequentially when chat opens
  useEffect(() => {
    if (!isOpen || greetingDone) return
    setLocalMessages([])
    setGreetingDone(true)

    BOT_MESSAGES.forEach(({ delay, text }, idx) => {
      // Show typing indicator just before each message
      setTimeout(() => setIsTyping(true), delay - 500 < 0 ? 0 : delay - 500)
      setTimeout(() => {
        setIsTyping(false)
        setLocalMessages(prev => [...prev, {
          sender: 'support',
          message: text,
          timestamp: new Date().toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' })
        }])
      }, delay)
    })
  }, [isOpen])

  // Merge server messages with local ones.
  // Only pull support/admin replies from the server — customer messages
  // are added to localMessages immediately in handleSend so they never
  // disappear or duplicate when the poll overwrites chatMessages.
  const allMessages = [
    ...localMessages,
    ...messages
      .filter(m => m.sender !== 'customer')
      .map(m => ({ ...m, timestamp: m.timestamp ? new Date(m.timestamp).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' }) : '' }))
  ]

  const handleSend = (text) => {
    const trimmed = text.trim()
    if (!trimmed) return
    // Add to local messages immediately — visible for both guests and logged-in users
    setLocalMessages(prev => [...prev, {
      sender: 'customer',
      message: trimmed,
      timestamp: new Date().toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' })
    }])
    onSendMessage(trimmed) // posts to API if logged in
    setInput('')
  }

  const handleQuickReply = (text) => {
    // Add customer message locally for instant feedback
    setLocalMessages(prev => [...prev, {
      sender: 'customer',
      message: text,
      timestamp: new Date().toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' })
    }])
    // Bot auto-reply after a short delay
    setTimeout(() => setIsTyping(true), 400)
    setTimeout(() => {
      setIsTyping(false)
      setLocalMessages(prev => [...prev, {
        sender: 'support',
        message: "Thanks for reaching out! Our team will get back to you shortly. In the meantime, you can also email us at support@getsmart.com 💌",
        timestamp: new Date().toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' })
      }])
    }, 1600)
  }

  if (!isOpen) return null

  const userName = user?.name || user?.email?.split('@')[0] || 'there'

  return (
    <motion.div
      initial={{ opacity: 0, y: 60, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 60, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 300, damping: 28 }}
      style={{
        position: 'fixed', bottom: '100px', right: '20px',
        width: 'min(360px, calc(100vw - 32px))',
        height: '520px', background: 'white', borderRadius: '24px',
        boxShadow: '0 24px 60px rgba(0,0,0,0.18)', zIndex: 1000,
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
        border: '1px solid rgba(0,0,0,0.06)'
      }}
    >
      {/* ── Header ── */}
      <div style={{ padding: '16px 20px', background: 'var(--accent-gradient)', color: 'white' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Agent avatar */}
            <div style={{ position: 'relative' }}>
              <div style={{
                width: '40px', height: '40px', borderRadius: '50%',
                background: 'rgba(255,255,255,0.25)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '18px', border: '2px solid rgba(255,255,255,0.4)'
              }}>🧑‍💼</div>
              {/* Online dot */}
              <div style={{
                position: 'absolute', bottom: '1px', right: '1px',
                width: '10px', height: '10px', borderRadius: '50%',
                background: '#4ade80', border: '2px solid white'
              }} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '15px' }}>GetSmart Support</div>
              <div style={{ fontSize: '11px', opacity: 0.85 }}>🟢 Online — typically replies instantly</div>
            </div>
          </div>
          <button onClick={onClose} style={{ color: 'white', padding: '6px', borderRadius: '10px', background: 'rgba(255,255,255,0.15)' }}>
            <X size={18} />
          </button>
        </div>
      </div>

      {/* ── Greeting banner ── */}
      <div style={{
        padding: '10px 20px',
        background: 'linear-gradient(135deg, #e8f4fd, #f0f7ff)',
        borderBottom: '1px solid rgba(0,122,255,0.08)',
        fontSize: '13px', color: '#1a6fbf', fontWeight: 600,
        display: 'flex', alignItems: 'center', gap: '8px'
      }}>
        <span>👋</span>
        <span>Hi {userName}! We usually reply within a few minutes.</span>
      </div>

      {/* ── Messages ── */}
      <div
        ref={scrollRef}
        style={{
          flex: 1, padding: '16px 16px 8px',
          overflowY: 'auto', display: 'flex',
          flexDirection: 'column', gap: '10px',
          background: '#f6f8fa'
        }}
      >
        {allMessages.map((m, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: m.sender === 'customer' ? 'flex-end' : 'flex-start',
              gap: '3px'
            }}
          >
            {m.sender !== 'customer' && (
              <div style={{ fontSize: '11px', color: '#999', paddingLeft: '4px', fontWeight: 600 }}>Support</div>
            )}
            <div style={{
              maxWidth: '82%',
              padding: '10px 14px',
              borderRadius: m.sender === 'customer' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
              background: m.sender === 'customer' ? 'var(--accent-primary)' : 'white',
              color: m.sender === 'customer' ? 'white' : 'var(--text-primary)',
              fontSize: '14px', lineHeight: 1.5,
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
            }}>
              {m.message}
            </div>
            {m.timestamp && (
              <div style={{ fontSize: '10px', color: '#bbb', paddingLeft: m.sender !== 'customer' ? '4px' : '0', paddingRight: m.sender === 'customer' ? '4px' : '0' }}>
                {m.timestamp}
              </div>
            )}
          </motion.div>
        ))}

        {/* Typing indicator */}
        {isTyping && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '3px' }}>
            <div style={{ fontSize: '11px', color: '#999', paddingLeft: '4px', fontWeight: 600 }}>Support</div>
            <div style={{
              padding: '10px 16px', borderRadius: '18px 18px 18px 4px',
              background: 'white', boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              display: 'flex', gap: '5px', alignItems: 'center'
            }}>
              {[0, 1, 2].map(i => (
                <motion.div
                  key={i}
                  animate={{ y: [0, -5, 0] }}
                  transition={{ repeat: Infinity, duration: 0.7, delay: i * 0.18 }}
                  style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'var(--accent-primary)', opacity: 0.7 }}
                />
              ))}
            </div>
          </motion.div>
        )}

        {/* Quick-reply chips — shown after greeting finishes & no user messages yet */}
        {greetingDone && !isTyping && allMessages.length >= BOT_MESSAGES.length && allMessages.filter(m => m.sender === 'customer').length === 0 && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
            {QUICK_REPLIES.map(qr => (
              <button
                key={qr}
                onClick={() => handleQuickReply(qr)}
                style={{
                  padding: '8px 14px', borderRadius: '20px',
                  background: 'white', border: '1.5px solid var(--accent-primary)',
                  color: 'var(--accent-primary)', fontSize: '12px', fontWeight: 700,
                  cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,122,255,0.1)',
                  transition: 'all 0.15s'
                }}
                onMouseEnter={e => { e.target.style.background = 'var(--accent-primary)'; e.target.style.color = 'white' }}
                onMouseLeave={e => { e.target.style.background = 'white'; e.target.style.color = 'var(--accent-primary)' }}
              >
                {qr}
              </button>
            ))}
          </motion.div>
        )}
      </div>

      {/* ── Input bar ── */}
      <div style={{ padding: '12px 16px', borderTop: '1px solid #eee', display: 'flex', gap: '10px', background: 'white', alignItems: 'center' }}>
        <input
          placeholder="Type a message..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => { if (e.key === 'Enter') handleSend(input) }}
          style={{
            flex: 1, border: 'none', background: '#f0f2f5',
            padding: '11px 18px', borderRadius: '24px', fontSize: '14px',
            outline: 'none'
          }}
        />
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => handleSend(input)}
          style={{
            width: '42px', height: '42px', borderRadius: '50%',
            background: input.trim() ? 'var(--accent-primary)' : '#e0e0e0',
            color: 'white', display: 'flex', alignItems: 'center',
            justifyContent: 'center', transition: 'background 0.2s', flexShrink: 0
          }}
        >
          <Send size={17} />
        </motion.button>
      </div>
    </motion.div>
  )
}

const ProfileView = ({ user, onBack, onLogout, onAdminClick, onChatOpen, toast, token, orders, setOrders }) => {
  const [expandedOrder, setExpandedOrder] = useState(null)
  const [loading, setLoading] = useState(false)
  const [sendingEmail, setSendingEmail] = useState(false)
  const [cancellingId, setCancellingId] = useState(null)

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return
    setCancellingId(orderId)
    try {
      const res = await fetch(`${API_URL}/orders/${orderId}/cancel`, { method: 'PATCH' })
      if (res.ok) {
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'Cancelled' } : o))
        toast.show('Order cancelled successfully', 'success')
      } else {
        const d = await res.json()
        toast.show(d.error || 'Could not cancel order', 'error')
      }
    } catch {
      // Offline fallback — update locally
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'Cancelled' } : o))
      toast.show('Order cancelled', 'success')
    } finally {
      setCancellingId(null)
    }
  }

  const handleEmailSupport = async () => {
    setSendingEmail(true)
    try {
      await fetch(`${API_URL}/support/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: user?.email?.split('@')[0] || 'Customer',
          email: user?.email || 'guest@getsmart.com',
          subject: 'Support Inquiry from App',
          message: 'Customer requested support via the Profile view.'
        })
      })
      toast.show('Support request sent! We will email you back.', 'success')
    } catch (err) {
      toast.show('Failed to send request', 'error')
    } finally {
      setSendingEmail(false)
    }
  }

  // Fetch live orders from server
  useEffect(() => {
    if (user?.email) {
      setLoading(true)
      fetch(`${API_URL}/orders?email=${user.email}`)
        .then(r => r.json())
        .then(data => {
          if (Array.isArray(data)) setOrders(data)
        })
        .catch(err => console.error('Failed to sync orders:', err))
        .finally(() => setLoading(false))
    }
  }, [user?.email])

  // Unified orders from App state

  const statusSteps = ['Processing', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered']
  const getStepIndex = (status) => statusSteps.indexOf(status)

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ paddingBottom: '160px' }}>
      <header style={{ 
        padding: '24px', 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        background: 'rgba(252, 252, 252, 0.8)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(0,0,0,0.05)'
      }}>
        <h1 style={{ fontSize: '20px', fontWeight: 700 }}>My Profile</h1>
      </header>

      <div className="responsive-container" style={{ padding: '24px' }}>
        {/* Profile Header */}
        <div style={{ 
          background: 'white', 
          padding: '30px 24px', 
          borderRadius: '24px', 
          boxShadow: 'var(--card-shadow)', 
          textAlign: 'center',
          marginBottom: '32px',
          border: '1px solid rgba(0,0,0,0.03)'
        }}>
          <div style={{ 
            width: '80px', 
            height: '80px', 
            borderRadius: '50%', 
            background: 'var(--accent-gradient)', 
            margin: '0 auto 16px', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            fontSize: '32px',
            color: 'white',
            fontWeight: 800
          }}>
            {user?.email ? user.email[0].toUpperCase() : 'U'}
          </div>
          <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '4px' }}>{user?.name || user?.email?.split('@')[0] || 'Guest'}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{user?.email || 'guest@getsmart.com'}</p>
        </div>

        {/* Order History Section */}
        <div className="section-title">My Orders</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '40px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>Loading orders...</div>
          ) : orders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 24px', background: 'white', borderRadius: '24px', border: '2px dashed rgba(0,0,0,0.05)' }}>
              <Package size={40} color="var(--accent-primary)" opacity={0.3} style={{ marginBottom: '16px' }} />
              <h3 style={{ fontSize: '18px', marginBottom: '6px' }}>No orders yet</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Your order history will appear here.</p>
            </div>
          ) : orders.map(order => (
            <div key={order.id} style={{ 
              background: 'white', 
              padding: '20px', 
              borderRadius: '20px', 
              boxShadow: 'var(--card-shadow)',
              border: expandedOrder === order.id ? '2px solid var(--accent-primary)' : '1px solid rgba(0,0,0,0.02)',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
              onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span style={{ fontWeight: 700, fontSize: '15px' }}>Order #GS-{String(order.id).padStart(3, '0')}</span>
                <span style={{ 
                  fontSize: '12px', 
                  fontWeight: 700, 
                  padding: '4px 10px', 
                  borderRadius: '20px',
                  background: order.status === 'Delivered' ? 'rgba(52,199,89,0.1)' : order.status === 'Shipped' ? 'rgba(59,130,246,0.1)' : order.status === 'Cancelled' ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.1)',
                  color: order.status === 'Delivered' ? 'var(--success)' : order.status === 'Shipped' ? '#3b82f6' : order.status === 'Cancelled' ? '#ef4444' : '#f59e0b'
                }}>
                  {order.status}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: 'var(--text-secondary)' }}>
                <span>{new Date(order.created_at).toLocaleDateString('en-PK', { year: 'numeric', month: 'short', day: 'numeric' })} • {order.items?.length || 0} items</span>
                <span style={{ fontWeight: 800, color: 'var(--text-primary)' }}>Rs. {Number(order.total).toLocaleString()}</span>
              </div>

              {/* Expanded Order Details */}
              <AnimatePresence>
              {expandedOrder === order.id && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }} 
                  animate={{ height: 'auto', opacity: 1 }} 
                  exit={{ height: 0, opacity: 0 }}
                  style={{ overflow: 'hidden' }}
                >
                  <div style={{ borderTop: '1px solid rgba(0,0,0,0.05)', marginTop: '16px', paddingTop: '16px' }}>
                    {/* Tracking Timeline */}
                    {order.status !== 'Cancelled' && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', padding: '0 8px' }}>
                        {statusSteps.map((step, i) => {
                          const active = i <= getStepIndex(order.status)
                          return (
                            <div key={step} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', flex: 1, position: 'relative' }}>
                              {i > 0 && <div style={{ position: 'absolute', top: '12px', right: '50%', width: '100%', height: '2px', background: active ? 'var(--accent-primary)' : '#eee', zIndex: 0 }} />}
                                <div style={{ 
                                  width: '24px', height: '24px', borderRadius: '50%', 
                                  background: active ? 'var(--accent-primary)' : '#eee', 
                                  display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1,
                                  boxShadow: active ? '0 4px 10px rgba(0,122,255,0.2)' : 'none'
                                }}>
                                  {i === 0 ? <Clock size={12} color={active ? 'white' : '#999'} /> : 
                                   i === 1 ? <Package size={12} color={active ? 'white' : '#999'} /> : 
                                   i === 2 ? <Truck size={12} color={active ? 'white' : '#999'} /> : 
                                   i === 3 ? <MapPin size={12} color={active ? 'white' : '#999'} /> : 
                                   <CheckCircle size={12} color={active ? 'white' : '#999'} />}
                                </div>
                              <span style={{ fontSize: '10px', fontWeight: 600, color: active ? 'var(--accent-primary)' : '#999' }}>{step}</span>
                            </div>
                          )
                        })}
                      </div>
                    )}

                    {/* Items */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {(order.items || []).map((item, idx) => (
                        <div key={idx} style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                          {item.product_image && <img src={item.product_image} style={{ width: '40px', height: '40px', borderRadius: '8px', objectFit: 'cover' }} alt="" />}
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '13px', fontWeight: 600 }}>{item.product_name || 'Product'}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Qty: {item.quantity} {item.size ? `• Size: ${item.size}` : ''}</div>
                          </div>
                          <span style={{ fontSize: '13px', fontWeight: 700 }}>Rs. {Number(item.price).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>

                    {/* Cancel Order Button */}
                    {order.status === 'Processing' && (
                      <button
                        onClick={(e) => { e.stopPropagation(); handleCancelOrder(order.id) }}
                        disabled={cancellingId === order.id}
                        style={{
                          marginTop: '16px', width: '100%', padding: '12px',
                          borderRadius: '14px', background: 'rgba(239,68,68,0.07)',
                          color: '#ef4444', fontWeight: 700, fontSize: '14px',
                          border: '1px solid rgba(239,68,68,0.2)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                          opacity: cancellingId === order.id ? 0.6 : 1,
                          cursor: cancellingId === order.id ? 'not-allowed' : 'pointer'
                        }}
                      >
                        <XCircle size={16} />
                        {cancellingId === order.id ? 'Cancelling...' : 'Cancel Order'}
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
              </AnimatePresence>
            </div>
          ))}
        </div>

        {/* Support Section */}
        <div className="section-title">Customer Care</div>
        <div style={{ 
          background: 'white', 
          padding: '24px', 
          borderRadius: '24px', 
          boxShadow: 'var(--card-shadow)',
          border: '1px solid rgba(0,0,0,0.02)',
          marginBottom: '32px'
        }}>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: '1.6' }}>
            Need help with your order or have a question? Our team is available 24/7.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <button 
              onClick={handleEmailSupport}
              disabled={sendingEmail}
              style={{ 
                width: '100%', 
                padding: '14px', 
                background: '#fcfcfc', 
                borderRadius: '14px', 
                border: '1px solid rgba(0,0,0,0.05)',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                fontSize: '14px',
                fontWeight: 600,
                opacity: sendingEmail ? 0.6 : 1
              }}
            >
              <Mail size={18} color="var(--accent-primary)" /> {sendingEmail ? 'Sending...' : 'Email Support'}
            </button>
            <button 
              onClick={onChatOpen}
              style={{ 
                width: '100%', 
                padding: '14px', 
                background: '#fcfcfc', 
                borderRadius: '14px', 
                border: '1px solid rgba(0,0,0,0.05)',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                fontSize: '14px',
                fontWeight: 600
              }}
            >
              <MessageSquare size={18} color="var(--accent-primary)" /> Live Chat
            </button>
          </div>
        </div>

        <button 
          onClick={onLogout}
          style={{ 
            width: '100%', 
            padding: '18px', 
            borderRadius: '16px', 
            background: 'rgba(255,59,48,0.05)', 
            color: 'var(--danger)',
            fontSize: '16px',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px'
          }}
        >
          <LogOut size={20} /> Sign Out
        </button>
      </div>
    </motion.div>
  )
}

const AdminView = ({ products, onAddProduct, onBack }) => {
  const [newProduct, setNewProduct] = useState({ name: '', price: '', stock: '', description: '', category: 'Men', image: null })
  const [isDragging, setIsDragging] = useState(false)
  const [activeTab, setActiveTab] = useState('overview')

  const handleImageUpload = (file) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = (e) => setNewProduct(prev => ({ ...prev, image: e.target.result }))
    reader.readAsDataURL(file)
  }

  const onDragOver = (e) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const onDragLeave = (e) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const onDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImageUpload(e.dataTransfer.files[0])
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!newProduct.name || !newProduct.price) return
    onAddProduct({ 
      ...newProduct, 
      price: parseInt(newProduct.price), 
      oldPrice: parseInt(newProduct.price) * 1.2,
      stock: parseInt(newProduct.stock) || 0,
      description: newProduct.description,
      image: newProduct.image || 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=400'
    })
    setNewProduct({ name: '', price: '', stock: '', description: '', category: 'Men', image: null })
    alert('Product added successfully!')
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ padding: '0 0 160px 0' }}>
      <header style={{ 
        padding: '24px', 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        background: 'rgba(252, 252, 252, 0.8)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(0,0,0,0.05)'
      }}>
        <h1 style={{ fontSize: '20px', fontWeight: 700 }}>Admin Dashboard</h1>
      </header>

      <div style={{ display: 'flex', padding: '0 24px', gap: '8px', marginBottom: '24px', marginTop: '16px', overflowX: 'auto', msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
        {['overview', 'messages', 'inventory'].map(tab => (
          <button 
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '10px 20px',
              borderRadius: '20px',
              fontWeight: 700,
              fontSize: '14px',
              textTransform: 'capitalize',
              whiteSpace: 'nowrap',
              background: activeTab === tab ? 'var(--accent-primary)' : 'rgba(0,0,0,0.05)',
              color: activeTab === tab ? 'white' : 'var(--text-primary)'
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      <div style={{ padding: '0 24px 24px 24px' }}>
        {activeTab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ background: 'var(--accent-gradient)', padding: '24px', borderRadius: '24px', color: 'white', boxShadow: '0 10px 30px rgba(0,122,255,0.2)' }}>
              <div style={{ opacity: 0.8, fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>Total Sales (This Month)</div>
              <div style={{ fontSize: '32px', fontWeight: 800 }}>Rs. 1,42,500</div>
              <div style={{ marginTop: '16px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ background: 'rgba(255,255,255,0.2)', padding: '4px 8px', borderRadius: '8px' }}>+15% from last month</span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '16px' }}>
              <div style={{ flex: 1, background: 'white', padding: '20px', borderRadius: '20px', border: '1px solid rgba(0,0,0,0.05)', boxShadow: 'var(--card-shadow)' }}>
                <div style={{ opacity: 0.6, fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Active Orders</div>
                <div style={{ fontSize: '24px', fontWeight: 800 }}>24</div>
              </div>
              <div style={{ flex: 1, background: 'white', padding: '20px', borderRadius: '20px', border: '1px solid rgba(0,0,0,0.05)', boxShadow: 'var(--card-shadow)' }}>
                <div style={{ opacity: 0.6, fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Customers</div>
                <div style={{ fontSize: '24px', fontWeight: 800 }}>892</div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'messages' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {[
              { id: 1, name: 'Ahmed R.', subject: 'Order Delay', time: '2h ago', status: 'unread' },
              { id: 2, name: 'Sana K.', subject: 'Return Request', time: '5h ago', status: 'read' },
              { id: 3, name: 'Zain B.', subject: 'Product Question', time: '1d ago', status: 'read' },
            ].map(msg => (
              <div key={msg.id} style={{ background: 'white', padding: '20px', borderRadius: '20px', border: '1px solid rgba(0,0,0,0.05)', boxShadow: 'var(--card-shadow)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ fontWeight: 700 }}>{msg.name}</div>
                    {msg.status === 'unread' && <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-primary)' }} />}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{msg.time}</div>
                </div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>{msg.subject}</div>
                <button style={{ marginTop: '12px', fontSize: '13px', color: 'var(--accent-primary)', fontWeight: 700 }}>Reply</button>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'inventory' && (
          <>
        <div className="section-title">Add New Product</div>
        <form onSubmit={handleSubmit} style={{ background: 'white', padding: '24px', borderRadius: '24px', boxShadow: 'var(--card-shadow)', marginBottom: '40px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div 
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            style={{ 
              border: `2px dashed ${isDragging ? 'var(--accent-primary)' : '#ddd'}`, 
              borderRadius: '16px', 
              padding: '20px', 
              textAlign: 'center',
              background: isDragging ? 'rgba(0,122,255,0.05)' : '#fcfcfc',
              cursor: 'pointer',
              position: 'relative',
              overflow: 'hidden',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              minHeight: '120px'
            }}
          >
            <input 
              type="file" 
              accept="image/*" 
              onChange={e => handleImageUpload(e.target.files[0])} 
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
            />
            {newProduct.image ? (
              <img src={newProduct.image} alt="Preview" style={{ width: '100px', height: '100px', objectFit: 'cover', borderRadius: '12px' }} />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
                <Upload size={32} color="var(--accent-primary)" opacity={0.5} />
                <span style={{ fontSize: '14px', fontWeight: 600 }}>Drag & Drop Image</span>
                <span style={{ fontSize: '12px' }}>or click to browse</span>
              </div>
            )}
          </div>
          <input 
            placeholder="Product Name" 
            value={newProduct.name}
            onChange={e => setNewProduct({...newProduct, name: e.target.value})}
            style={{ padding: '14px', borderRadius: '12px', border: '1px solid #eee' }}
          />
          <input 
            placeholder="Price (Rs.)" 
            type="number"
            value={newProduct.price}
            onChange={e => setNewProduct({...newProduct, price: e.target.value})}
            style={{ padding: '14px', borderRadius: '12px', border: '1px solid #eee' }}
          />
          <input 
            placeholder="Stock Quantity" 
            type="number"
            value={newProduct.stock}
            onChange={e => setNewProduct({...newProduct, stock: e.target.value})}
            style={{ padding: '14px', borderRadius: '12px', border: '1px solid #eee' }}
          />
          <textarea 
            placeholder="Product Requirements / Description" 
            value={newProduct.description}
            onChange={e => setNewProduct({...newProduct, description: e.target.value})}
            style={{ padding: '14px', borderRadius: '12px', border: '1px solid #eee', resize: 'none', height: '80px' }}
          />
          <select 
            value={newProduct.category}
            onChange={e => setNewProduct({...newProduct, category: e.target.value})}
            style={{ padding: '14px', borderRadius: '12px', border: '1px solid #eee', background: 'white' }}
          >
            <option>Men</option>
            <option>Women</option>
            <option>Kids</option>
          </select>
          <button type="submit" className="btn-primary" style={{ padding: '16px' }}>Add to Inventory</button>
        </form>

        <div className="section-title">Current Inventory ({products.length} Items)</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {products.map(p => (
            <div key={p.id} style={{ display: 'flex', gap: '12px', background: 'white', padding: '12px', borderRadius: '16px', border: '1px solid rgba(0,0,0,0.02)', alignItems: 'center' }}>
              <img src={p.image} style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '8px' }} alt="" />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: '14px' }}>{p.name}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {p.category} • Rs. {p.price}
                  {p.stock !== undefined && ` • Stock: ${p.stock}`}
                </div>
                {p.description && <div style={{ fontSize: '11px', color: '#888', marginTop: '4px' }}>{p.description.substring(0, 40)}{p.description.length > 40 ? '...' : ''}</div>}
              </div>
              <button style={{ color: 'var(--danger)', padding: '8px' }}><X size={18} /></button>
            </div>
          ))}
        </div>
        </>
        )}
      </div>
    </motion.div>
  )
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('gs_token'))
  const [screen, setScreen] = useState(token ? 'home' : 'login')
  const [user, setUser] = useState(null)
  const [cart, setCart] = useState(JSON.parse(localStorage.getItem('gs_cart') || '[]'))
  const [wishlist, setWishlist] = useState(JSON.parse(localStorage.getItem('gs_wishlist') || '[]'))
  const [orders, setOrders] = useState(JSON.parse(localStorage.getItem('gs_orders') || '[]'))
  const [recentlyViewed, setRecentlyViewed] = useState(JSON.parse(localStorage.getItem('gs_recently_viewed') || '[]'))
  const [products, setProducts] = useState([])
  const [priceFilter, setPriceFilter] = useState(null)
  const [sortOrder, setSortOrder] = useState('newest')
  const [settings, setSettings] = useState(null)
  const { toasts, show: showToast, dismiss: dismissToast } = useToast()

  const toast = { toasts, show: showToast, dismiss: dismissToast }

  // Auto-login & initial data
  useEffect(() => {
    const savedToken = localStorage.getItem('gs_token')
    if (savedToken) {
      fetch(`${API_URL}/auth/me`, {
        headers: { 'Authorization': `Bearer ${savedToken}` }
      })
      .then(r => r.json())
      .then(data => {
        if (!data.error) {
          setUser(data)
          setToken(savedToken)
        } else {
          localStorage.removeItem('gs_token')
        }
      })
      .catch(() => {})
    }

    fetch(`${API_URL}/products`)
      .then(r => r.json())
      .then(data => {
        const mapped = data.map(p => ({
          ...p,
          oldPrice: p.old_price || Math.round(p.price * 1.2),
          gallery: p.image ? [p.image] : []
        }));
        setProducts(mapped);
      })
      .catch(() => {
        console.log('API not available, using local data');
        setProducts(PRODUCTS_DATA);
      });

    fetch(`${API_URL}/settings`)
      .then(r => r.json())
      .then(data => setSettings(data))
      .catch(() => {});
  }, [])

  useEffect(() => { localStorage.setItem('gs_token', token || '') }, [token])
  useEffect(() => { localStorage.setItem('gs_cart', JSON.stringify(cart)) }, [cart])
  useEffect(() => { localStorage.setItem('gs_wishlist', JSON.stringify(wishlist)) }, [wishlist])
  useEffect(() => { localStorage.setItem('gs_orders', JSON.stringify(orders)) }, [orders])
  useEffect(() => { localStorage.setItem('gs_recently_viewed', JSON.stringify(recentlyViewed)) }, [recentlyViewed])

  // ── Push Notification helper ──
  const sendNotification = useCallback((title, body, icon = '🛍️') => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: '/favicon.ico' })
    }
  }, [])

  // Request permission once on app load
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }, [])

  // ── Track Recently Viewed ──
  const handleSelectProduct = useCallback((product) => {
    setSelectedProduct(product)
    setRecentlyViewed(prev => {
      const filtered = prev.filter(p => p.id !== product.id)
      return [product, ...filtered].slice(0, 10)
    })
    setScreen('detail')
  }, [])

  // ── Share Product ──
  const handleShare = useCallback(async (product) => {
    const url = `${window.location.origin}?product=${product.id}`
    const shareData = {
      title: `Check out ${product.name} on GetSmart!`,
      text: `${product.name} — only Rs. ${product.price} 🔥`,
      url
    }
    if (navigator.share) {
      try { await navigator.share(shareData) } catch {}
    } else {
      navigator.clipboard.writeText(url)
      toast.show('Product link copied to clipboard! 🔗', 'success')
    }
  }, [toast])

  const [reviews, setReviews] = useState({
    '1': [
      { user: 'Ahmed R.', rating: 5, comment: 'Amazing quality! The fabric is very breathable.', date: '2 days ago' },
      { user: 'Sana K.', rating: 4, comment: 'Great fit, but delivery took an extra day.', date: '1 week ago' },
    ],
    '2': [
      { user: 'Zain B.', rating: 5, comment: 'Best cargo pants I have ever owned. Super durable.', date: '3 days ago' }
    ]
  })
  const [shippingInfo, setShippingInfo] = useState({ name: '', email: '', address: '', phone: '', paymentMethod: 'COD' })
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [orderDetails, setOrderDetails] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [chatOpen, setChatOpen] = useState(false)
  const [chatMessages, setChatMessages] = useState([])

  // Polling for chat messages
  useEffect(() => {
    let interval;
    if (chatOpen && user?.email) {
      const fetchChat = () => {
        fetch(`${API_URL}/chat/${user.email}`)
          .then(r => r.json())
          .then(setChatMessages)
          .catch(() => {});
      };
      fetchChat();
      interval = setInterval(fetchChat, 5000);
    }
    return () => clearInterval(interval);
  }, [chatOpen, user?.email])

  const handleSendMessage = async (msg) => {
    if (!msg.trim()) return;
    // Guests can chat too — only post to API if logged in
    if (user?.email) {
      const newMsg = { user_email: user.email, message: msg, sender: 'customer' };
      try {
        await fetch(`${API_URL}/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newMsg)
        });
      } catch (err) {
        toast.show('Failed to send message', 'error');
      }
    }
    // Note: message display is handled locally inside ChatOverlay
  }

  const handleAddReview = (productId, review) => {
    setReviews(prev => ({
      ...prev,
      [productId]: [review, ...(prev[productId] || [])]
    }))
  }

  const filteredProducts = useMemo(() => {
    let list = products || []
    if (selectedCategory) {
      list = list.filter(p => p.category === selectedCategory)
    }
    if (searchQuery) {
      list = list.filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }
    if (priceFilter === 'Under Rs.3000') {
      list = list.filter(p => p.price < 3000)
    } else if (priceFilter === 'Sale') {
      list = list.filter(p => p.discount)
    } else if (priceFilter === 'New') {
      list = list.slice(0, Math.ceil(list.length / 2))
    }

    // Sorting
    if (sortOrder === 'low-to-high') {
      list = [...list].sort((a, b) => a.price - b.price)
    } else if (sortOrder === 'high-to-low') {
      list = [...list].sort((a, b) => b.price - a.price)
    } else if (sortOrder === 'newest') {
      list = [...list].reverse() // Simple simulation of newest
    }

    return list
  }, [selectedCategory, searchQuery, priceFilter, sortOrder, products])

  const handleAddToCart = (product) => {
    // Stock validation
    if (product.stock !== undefined && product.stock <= 0) {
      toast.show('This item is out of stock', 'error')
      return
    }
    const existingIndex = cart.findIndex(item => item.id === product.id && item.selectedSize === product.selectedSize)
    if (existingIndex > -1) {
      const currentQty = cart[existingIndex].quantity
      if (product.stock !== undefined && currentQty >= product.stock) {
        toast.show(`Only ${product.stock} left in stock`, 'error')
        return
      }
      const newCart = [...cart]
      newCart[existingIndex].quantity += 1
      setCart(newCart)
    } else {
      setCart([...cart, { ...product, quantity: 1 }])
    }
    toast.show(`${product.name} added to cart!`, 'success')
    setScreen('cart')
  }

  const handleUpdateQuantity = (id, size, delta) => {
    const newCart = cart.map(item => {
      if (item.id === id && item.selectedSize === size) {
        const newQty = Math.max(1, item.quantity + delta)
        if (delta > 0 && item.stock !== undefined && newQty > item.stock) {
          toast.show(`Only ${item.stock} available`, 'error')
          return item
        }
        return { ...item, quantity: newQty }
      }
      return item
    })
    setCart(newCart)
  }

  const handleRemoveFromCart = (id, size) => {
    setCart(cart.filter(item => !(item.id === id && item.selectedSize === size)))
    toast.show('Item removed from cart', 'info')
  }

  const toggleWishlist = (product) => {
    if (wishlist.find(p => p.id === product.id)) {
      setWishlist(wishlist.filter(p => p.id !== product.id))
      toast.show('Removed from wishlist', 'info')
    } else {
      setWishlist([...wishlist, product])
      toast.show('Added to wishlist ❤️', 'success')
    }
  }

  const handleCompleteOrder = async (details) => {
    try {
      const res = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          customer: user ? { ...user, ...shippingInfo } : { name: shippingInfo.name, email: shippingInfo.email, phone: shippingInfo.phone, address: shippingInfo.address },
          items: cart,
          total: details.total,
          subtotal: details.subtotal,
          shipping: details.shipping,
          payment_method: details.payment_method || 'COD'
        })
      });
      const data = await res.json();
      const newOrder = { 
        id: data.order_id, 
        created_at: new Date().toISOString(), 
        status: 'Processing', 
        total: details.total, 
        items: cart.map(item => ({ ...item, product_name: item.name })) 
      };
      setOrders([newOrder, ...orders]); // Persist locally!
      setOrderDetails({ ...details, order_id: data.order_id })
      toast.show('Order placed successfully! 🎉', 'success')
      sendNotification('Order Confirmed! 🎉', `Your order #GS-${data.order_id} is being processed.`)
      // Re-fetch products to update stock
      fetch(`${API_URL}/products`).then(r => r.json()).then(data => {
        const mapped = data.map(p => ({ ...p, oldPrice: p.old_price || Math.round(p.price * 1.2), gallery: p.image ? [p.image] : [] }));
        setProducts(mapped);
      }).catch(() => {});
    } catch (err) {
      const mockOrder = { 
        id: Date.now(), 
        created_at: new Date().toISOString(), 
        status: 'Offline', 
        total: details.total, 
        items: cart.map(item => ({ ...item, product_name: item.name })) 
      };
      setOrders([mockOrder, ...orders]); // Persist locally!
      setOrderDetails({ ...details, order_id: mockOrder.id })
      toast.show('Order placed (offline mode)', 'info')
      sendNotification('Order Received 📦', 'Your order has been placed successfully!')
    }
    // Clear cart immediately in both state AND localStorage
    // so the cart never shows stale items even on hard refresh
    setCart([])
    localStorage.setItem('gs_cart', '[]')
    setShippingInfo({ name: '', email: '', address: '', phone: '', paymentMethod: 'COD' })
    setScreen('confirmed')
  }

  return (
    <div className="mobile-container" style={{ background: '#fff', position: 'relative', overflow: 'hidden' }}>
      <Toast toasts={toast.toasts} onDismiss={toast.dismiss} />
      <div style={{ height: '100%', overflowY: 'auto' }}>
        <AnimatePresence mode="wait">
        {settings?.is_maintenance === 'true' ? (
          <motion.div 
            key="maintenance"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ 
              height: '100%', display: 'flex', flexDirection: 'column', 
              alignItems: 'center', justifyContent: 'center', padding: '40px', 
              textAlign: 'center', background: 'white' 
            }}
          >
            <div style={{ fontSize: '64px', marginBottom: '24px' }}>🛠️</div>
            <h2 style={{ fontSize: '28px', fontWeight: 800, marginBottom: '12px' }}>We'll be back soon!</h2>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '15px' }}>
              {settings?.promo_text || "We're currently performing some scheduled maintenance to improve your shopping experience. Please check back shortly!"}
            </p>
            <div style={{ marginTop: '40px', padding: '20px', borderRadius: '20px', background: 'var(--bg-secondary)', width: '100%' }}>
              <div style={{ fontWeight: 700, fontSize: '13px', marginBottom: '4px' }}>Follow us for updates</div>
              <div style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>@GetSmartStore</div>
            </div>
          </motion.div>
        ) : (
          <>
          {screen === 'login' && <LoginScreen toast={toast} onLogin={(data) => { setUser(data.user); setToken(data.token); if (!data.user) { setOrders([]); localStorage.removeItem('gs_orders'); } setScreen('home'); }} />}
        
        {screen === 'home' && (
          <HomeView 
            onProductSelect={handleSelectProduct}
            onCategorySelect={(c) => { setSelectedCategory(c); setScreen('category') }}
            wishlist={wishlist}
            onToggleWishlist={toggleWishlist}
            searchQuery={searchQuery}
            onSearch={setSearchQuery}
            products={filteredProducts}
            priceFilter={priceFilter}
            setPriceFilter={setPriceFilter}
            settings={settings}
            recentlyViewed={recentlyViewed}
          />
        )}

        {screen === 'category' && (
          <CategoryView 
            name={selectedCategory}
            products={filteredProducts}
            wishlist={wishlist}
            onToggleWishlist={toggleWishlist}
            onBack={() => { setSelectedCategory(null); setScreen('home'); setSearchQuery('') }}
            onProductSelect={handleSelectProduct}
            searchQuery={searchQuery}
            onSearch={setSearchQuery}
            sortOrder={sortOrder}
            setSortOrder={setSortOrder}
            priceFilter={priceFilter}
            setPriceFilter={setPriceFilter}
          />
        )}

        {screen === 'detail' && selectedProduct && (
          <ProductDetailView 
            product={selectedProduct}
            isWishlisted={wishlist.some(p => p.id === selectedProduct.id)}
            onToggleWishlist={toggleWishlist}
            onBack={() => setScreen('category')}
            onAddToCart={handleAddToCart}
            wishlist={wishlist}
            onProductSelect={handleSelectProduct}
            productReviews={reviews[selectedProduct.id] || []}
            onAddReview={(review) => handleAddReview(selectedProduct.id, review)}
            products={products}
            recentlyViewed={recentlyViewed}
            onShare={handleShare}
          />
        )}

        {screen === 'wishlist' && (
          <WishlistView 
            wishlist={wishlist}
            onProductSelect={handleSelectProduct}
            onRemove={(id) => setWishlist(wishlist.filter(p => p.id !== id))}
          />
        )}

        {screen === 'cart' && (
          <CartView 
            cart={cart}
            onUpdateQuantity={handleUpdateQuantity}
            onRemove={handleRemoveFromCart}
            onCheckout={() => setScreen('checkout')}
          />
        )}

        {screen === 'checkout' && (
          <CheckoutView 
            cart={cart}
            shippingInfo={shippingInfo}
            setShippingInfo={setShippingInfo}
            onContinue={handleCompleteOrder}
          />
        )}

        {screen === 'confirmed' && (
          <ConfirmedView 
            orderDetails={orderDetails}
            shippingInfo={shippingInfo}
            onContinueShopping={() => setScreen('home')}
            onTrackOrder={() => setScreen('profile')}
          />
        )}
        {screen === 'profile' && (
          <ProfileView 
            user={user} 
            toast={toast}
            token={token}
            orders={orders} // Pass the orders!
            setOrders={setOrders}
            onBack={() => setScreen('home')} 
            onLogout={() => { setUser(null); setToken(null); setOrders([]); localStorage.removeItem('gs_token'); localStorage.removeItem('gs_orders'); setScreen('login') }}
            onChatOpen={() => setChatOpen(true)}
          />
        )}

        </>
        )}
        </AnimatePresence>

        <ChatOverlay 
          isOpen={chatOpen} 
          onClose={() => setChatOpen(false)} 
          user={user} 
          messages={chatMessages}
          onSendMessage={handleSendMessage}
        />
      </div>

      {screen !== 'login' && (
        <nav style={{ 
          position: 'fixed', 
          bottom: '20px', 
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'calc(100% - 40px)', 
          maxWidth: '410px', 
          height: '72px', 
          background: 'rgba(255, 255, 255, 0.85)', 
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderRadius: '24px',
          display: 'flex', 
          justifyContent: 'space-around', 
          alignItems: 'center', 
          zIndex: 100,
          boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
          border: '1px solid rgba(255,255,255,0.3)'
        }}>
          <motion.button 
            whileTap={{ scale: 0.8 }}
            onClick={() => setScreen('home')}
            style={{ 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              gap: '4px',
              color: screen === 'home' ? 'var(--accent-primary)' : '#999',
              background: 'none',
              border: 'none',
              padding: '0'
            }}
          >
            <Home size={24} color={screen === 'home' ? 'var(--accent-primary)' : '#999'} strokeWidth={screen === 'home' ? 2.5 : 2} />
            <span style={{ fontSize: '10px', fontWeight: 700 }}>Home</span>
          </motion.button>
          
          <motion.button 
            whileTap={{ scale: 0.8 }}
            onClick={() => setScreen('wishlist')} 
            style={{ 
              position: 'relative',
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              gap: '4px',
              color: screen === 'wishlist' ? 'var(--danger)' : '#999',
              background: 'none',
              border: 'none',
              padding: '0'
            }}
          >
            <Heart size={24} color={screen === 'wishlist' ? 'var(--danger)' : '#999'} fill={screen === 'wishlist' ? 'var(--danger)' : 'none'} strokeWidth={screen === 'wishlist' ? 2.5 : 2} />
            <span style={{ fontSize: '10px', fontWeight: 700 }}>Wishlist</span>
            {wishlist && wishlist.length > 0 && <span style={{ position: 'absolute', top: '-4px', right: '4px', background: 'var(--danger)', color: 'white', fontSize: '10px', width: '16px', height: '16px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, border: '2px solid white' }}>{wishlist.length}</span>}
          </motion.button>
          
          <motion.button 
            whileTap={{ scale: 0.8 }}
            onClick={() => setScreen('cart')} 
            style={{ 
              position: 'relative',
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              gap: '4px',
              color: screen === 'cart' ? 'var(--accent-primary)' : '#999',
              background: 'none',
              border: 'none',
              padding: '0'
            }}
          >
            <ShoppingBag size={24} color={screen === 'cart' ? 'var(--accent-primary)' : '#999'} strokeWidth={screen === 'cart' ? 2.5 : 2} />
            <span style={{ fontSize: '10px', fontWeight: 700 }}>Cart</span>
            {cart && cart.length > 0 && <span style={{ position: 'absolute', top: '-4px', right: '4px', background: 'var(--accent-primary)', color: 'white', fontSize: '10px', width: '16px', height: '16px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, border: '2px solid white' }}>{cart.reduce((sum, item) => sum + (item.quantity || 0), 0)}</span>}
          </motion.button>
          
          <motion.button 
            whileTap={{ scale: 0.8 }}
            onClick={() => setScreen('profile')}
            style={{ 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              gap: '4px',
              color: screen === 'profile' ? 'var(--accent-primary)' : '#999',
              background: 'none',
              border: 'none',
              padding: '0'
            }}
          >
            <User size={24} color={screen === 'profile' ? 'var(--accent-primary)' : '#999'} strokeWidth={screen === 'profile' ? 2.5 : 2} />
            <span style={{ fontSize: '10px', fontWeight: 700 }}>Profile</span>
          </motion.button>
          

        </nav>
      )}
    </div>
  )
}
