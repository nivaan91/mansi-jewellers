import { useEffect, useRef, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import {
  auth,
  authConfigured,
  appCheckConfigured,
  createDesignChat,
  firebaseApp,
  generateJewelleryConcept,
  getJewelleryRecommendations,
  signInWithProvider,
  signOutAccount,
} from './firebase'
import { fetchIndicativeMetalRates } from './marketRates'
import './App.css'

const products = [
  {
    name: 'The Noor Diamond Ring',
    category: 'Rings',
    price: '₹48,500',
    image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Meher Polki Necklace',
    category: 'Necklaces',
    price: '₹1,24,000',
    image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Ziya Gold Earrings',
    category: 'Earrings',
    price: '₹62,800',
    image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Aarohi Emerald Bracelet',
    category: 'Bracelets',
    price: '₹86,400',
    image: 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=900&q=85',
  },
]

const collections = [
  { name: 'Bridal', count: '48 designs', image: 'https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=900&q=85' },
  { name: 'Everyday Gold', count: '36 designs', image: 'https://images.unsplash.com/photo-1617038260897-41a1f14a8ca0?auto=format&fit=crop&w=900&q=85' },
  { name: 'Diamonds', count: '52 designs', image: 'https://images.unsplash.com/photo-1603561596112-db1d4d140b8c?auto=format&fit=crop&w=900&q=85' },
]

const marketClockLocations = [
  { label: 'India', flag: '🇮🇳', timeZone: 'Asia/Kolkata' },
  { label: 'New York', flag: '🇺🇸', timeZone: 'America/New_York' },
  { label: 'London', flag: '🇬🇧', timeZone: 'Europe/London' },
]
const appBasePath = import.meta.env.BASE_URL
const storyRouteHash = '#/our-story'
const mansiLogo = `${appBasePath}mansi-jewellers-logo.png`

function Icon({ name, size = 20 }) {
  const paths = {
    search: <><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></>,
    bag: <><path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>,
    arrow: <><path d="M5 12h14"/><path d="m14 7 5 5-5 5"/></>,
    home: <><path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10M9 20v-6h6v6"/></>,
    grid: <><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

function App() {
  const [page, setPage] = useState(() => window.location.hash === storyRouteHash ? 'story' : 'home')
  const [menuOpen, setMenuOpen] = useState(false)
  const [cart, setCart] = useState([])
  const [favorites, setFavorites] = useState([])
  const [panel, setPanel] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [notice, setNotice] = useState('')
  const [metalRates, setMetalRates] = useState(null)
  const [ratesLoading, setRatesLoading] = useState(true)
  const [ratesError, setRatesError] = useState('')
  const [rateRefreshKey, setRateRefreshKey] = useState(0)
  const [clockNow, setClockNow] = useState(() => new Date())
  const [accountUser, setAccountUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(authConfigured)
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState('')
  const [customError, setCustomError] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')
  const [aiChatInput, setAiChatInput] = useState('')
  const [aiChatMessages, setAiChatMessages] = useState([
    { role: 'model', text: 'Welcome to the Mansi design atelier. What kind of piece are you dreaming of?' },
  ])
  const [aiProjectName, setAiProjectName] = useState('')
  const [aiImagePrompt, setAiImagePrompt] = useState('')
  const [aiConceptImages, setAiConceptImages] = useState({ photo: '', render3d: '' })
  const [aiImageLoadingStyle, setAiImageLoadingStyle] = useState('')
  const [aiPreference, setAiPreference] = useState('')
  const [aiRecommendation, setAiRecommendation] = useState('')
  const [customDesignDetails, setCustomDesignDetails] = useState('')
  const assistantChat = useRef(null)
  const noticeTimer = useRef(null)

  useEffect(() => {
    document.title = page === 'story' ? 'Our story | Mansi Jewellers' : 'Mansi Jewellers'
  }, [page])

  useEffect(() => {
    const handleHistoryChange = () => {
      setPage(window.location.hash === storyRouteHash ? 'story' : 'home')
    }

    window.addEventListener('popstate', handleHistoryChange)
    return () => window.removeEventListener('popstate', handleHistoryChange)
  }, [])

  useEffect(() => {
    let active = true
    let controller

    const loadRates = async () => {
      controller?.abort()
      const currentController = new AbortController()
      controller = currentController
      setRatesLoading(true)

      try {
        const rates = await fetchIndicativeMetalRates(currentController.signal)
        if (!active) return
        setMetalRates(rates)
        setRatesError('')
      } catch (error) {
        if (!active || error.name === 'AbortError') return
        setRatesError(error.message || 'Live market rates are unavailable right now.')
      } finally {
        if (active && controller === currentController) setRatesLoading(false)
      }
    }

    void loadRates()
    const refreshTimer = window.setInterval(loadRates, 15 * 60 * 1000)
    return () => {
      active = false
      controller?.abort()
      window.clearInterval(refreshTimer)
    }
  }, [rateRefreshKey])

  useEffect(() => {
    const clockTimer = window.setInterval(() => setClockNow(new Date()), 1000)
    return () => window.clearInterval(clockTimer)
  }, [])

  useEffect(() => {
    if (!auth) return undefined

    return onAuthStateChanged(auth, (user) => {
      setAccountUser(user)
      setAuthLoading(false)
    }, (error) => {
      setAuthError(error.message)
      setAuthLoading(false)
    })
  }, [])

  useEffect(() => {
    if (!panel) return undefined

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setPanel(null)
    }

    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [panel])

  useEffect(() => () => window.clearTimeout(noticeTimer.current), [])

  const showNotice = (message) => {
    window.clearTimeout(noticeTimer.current)
    setNotice(message)
    noticeTimer.current = window.setTimeout(() => setNotice(''), 3500)
  }

  const openStoryPage = (event) => {
    event?.preventDefault()
    setPanel(null)
    setMenuOpen(false)
    if (window.location.hash !== storyRouteHash) {
      window.history.pushState({}, '', `${window.location.pathname}${storyRouteHash}`)
    }
    setPage('story')
    window.scrollTo(0, 0)
  }

  const returnToShop = () => {
    if (window.location.hash === storyRouteHash) {
      window.history.pushState({}, '', appBasePath)
    }
    setPage('home')
    window.scrollTo(0, 0)
  }

  const startCustomDesignFromStory = () => {
    returnToShop()
    setPanel('customize')
  }

  const addToBag = (name) => {
    setCart((items) => [...items, name])
    showNotice(`${name} added to your bag`)
  }

  const handleSignIn = async (provider) => {
    setAuthError('')
    setAuthBusy(true)
    try {
      await signInWithProvider(provider)
    } catch (error) {
      setAuthError(error.message || 'Sign-in failed. Please try again.')
    } finally {
      setAuthBusy(false)
    }
  }

  const handleSignOut = async () => {
    setAuthError('')
    setAuthBusy(true)
    try {
      await signOutAccount()
    } catch (error) {
      setAuthError(error.message || 'Could not sign out. Please try again.')
    } finally {
      setAuthBusy(false)
    }
  }

  const sendAiMessage = async (event) => {
    event.preventDefault()
    const message = aiChatInput.trim()
    if (!message || aiLoading) return

    setAiError('')
    setAiChatInput('')
    setAiChatMessages((messages) => [...messages, { role: 'user', text: message }])
    setAiLoading(true)
    try {
      assistantChat.current ??= createDesignChat()
      const result = await assistantChat.current.sendMessage(message)
      const reply = result.response.text()
      if (!reply.trim()) throw new Error('The design assistant returned an empty reply. Please try again.')
      setAiChatMessages((messages) => [...messages, { role: 'model', text: reply }])
    } catch (error) {
      setAiError(error.message || 'The design assistant could not respond. Please try again.')
    } finally {
      setAiLoading(false)
    }
  }

  const requestAiConcept = async (event) => {
    event.preventDefault()
    const prompt = aiImagePrompt.trim()
    const renderStyle = event.nativeEvent.submitter?.value
    if (!prompt || !['photo', 'render3d'].includes(renderStyle) || aiLoading) return

    setAiError('')
    setAiImageLoadingStyle(renderStyle)
    setAiLoading(true)
    try {
      const image = await generateJewelleryConcept(prompt, renderStyle)
      setAiConceptImages((images) => ({ ...images, [renderStyle]: image }))
    } catch (error) {
      setAiError(error.message || 'The design image could not be generated. Please try again.')
    } finally {
      setAiLoading(false)
      setAiImageLoadingStyle('')
    }
  }

  const requestAiRecommendation = async (event) => {
    event.preventDefault()
    const preference = aiPreference.trim()
    if (!preference || aiLoading) return

    setAiError('')
    setAiRecommendation('')
    setAiLoading(true)
    try {
      const catalog = products.map(({ name, category, price }) => ({ name, category, price }))
      setAiRecommendation(await getJewelleryRecommendations(preference, catalog))
    } catch (error) {
      setAiError(error.message || 'Jewellery recommendations could not be loaded. Please try again.')
    } finally {
      setAiLoading(false)
    }
  }

  const shareCustomRequest = async (event) => {
    event.preventDefault()
    setCustomError('')

    const formData = new FormData(event.currentTarget)
    const name = formData.get('name')
    const contact = formData.get('contact')
    const style = formData.get('style')
    const details = formData.get('details')
    const brief = [
      'Mansi Jewellers — Custom Jewellery Enquiry',
      `Name: ${name}`,
      `Contact: ${contact}`,
      `Piece: ${style}`,
      `Design details: ${details}`,
    ].join('\n')

    if (navigator.share) {
      try {
        await navigator.share({ title: 'Custom jewellery enquiry', text: brief })
        setPanel(null)
        showNotice('Your design brief is ready to share.')
      } catch (error) {
        if (error.name !== 'AbortError') setCustomError('Could not open the share menu. Please try again.')
      }
      return
    }

    try {
      await navigator.clipboard.writeText(brief)
      setPanel(null)
      showNotice('Design brief copied. Paste it into a message to Mansi Jewellers.')
    } catch {
      setCustomError('Could not copy your design brief. Please try again or contact the store directly.')
    }
  }

  const toggleFavorite = (name) => {
    setFavorites((current) => current.includes(name) ? current.filter((item) => item !== name) : [...current, name])
  }

  const searchResults = products.filter((product) =>
    `${product.name} ${product.category}`.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  )
  const cartTotal = cart.reduce((total, name) => {
    const product = products.find((item) => item.name === name)
    return total + (product ? Number(product.price.replace(/[^\d]/g, '')) : 0)
  }, 0)
  const marketRateRows = metalRates ? [
    { name: 'GOLD 999 · INDIAN BIS · 1 KG', ratePer10g: metalRates.gold24k * 0.999 * 10 },
    { name: 'GOLD 995 · INDIAN BIS · 1 KG', ratePer10g: metalRates.gold24k * 0.995 * 10 },
    { name: 'GOLD 22K · REFERENCE · 10 G', ratePer10g: metalRates.gold22k * 10 },
    { name: 'SILVER 999 · REFERENCE · 10 G', ratePer10g: metalRates.silver999 * 10 },
  ] : []
  const formatPrice = (value) => Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const formatClock = (timeZone) => new Intl.DateTimeFormat('en-IN', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(clockNow)

  if (page === 'story') {
    return (
      <main className="our-story-page">
        <div className="announcement">
          <span>Complimentary insured delivery across India</span>
          <span className="announcement-right">Book an appointment</span>
        </div>
        <header className="header story-page-header">
          <button className="story-back" type="button" onClick={returnToShop}>← <span>Back to shop</span></button>
          <a className="brand" href={appBasePath} aria-label="Mansi Jewellers home" onClick={(event) => { event.preventDefault(); returnToShop() }}>
            <span className="brand-ornament" aria-hidden="true">✦</span>
            <img className="brand-logo" src={mansiLogo} alt="Mansi Jewellers" />
            <span className="brand-ornament bottom" aria-hidden="true">✧</span>
          </a>
          <button className="story-page-cta" type="button" onClick={startCustomDesignFromStory}>Create a design <Icon name="arrow" size={16} /></button>
        </header>

        <section className="story-page-hero">
          <div className="story-page-copy">
            <p className="eyebrow">THE MANSI JEWELLERS STORY</p>
            <h1>Where Every Piece of Jewellery <em>Carries a Story.</em></h1>
            <p>Every great journey begins with a dream, and Mansi Jewellers is a reflection of a dream built on trust, dedication and a passion for jewellery.</p>
            <p className="story-page-location">Mulund West, Mumbai</p>
            <button className="primary-button" type="button" onClick={startCustomDesignFromStory}>Begin a custom design <Icon name="arrow" /></button>
          </div>
          <div className="story-page-art" aria-hidden="true">
            <span className="story-art-orbit story-art-orbit-one" />
            <span className="story-art-orbit story-art-orbit-two" />
            <span className="story-art-gem">✦</span>
            <p>MADE FOR YOUR MOMENTS</p>
          </div>
        </section>

        <section className="story-page-intro">
          <p className="eyebrow">MORE THAN AN ORNAMENT</p>
          <h2>Jewellery is an emotion, a memory, and a symbol of togetherness.</h2>
          <p>Over the years, the philosophy behind the business has been simple: jewellery is not merely an ornament; it is an emotion, a memory and a symbol of togetherness. Every customer who walks through the doors deserves personal attention, genuine guidance and a memorable shopping experience.</p>
        </section>

        <section className="story-page-values" aria-label="Our approach">
          <article>
            <span>01</span>
            <h2>Honesty, quality and care</h2>
            <p>Built around honesty, quality and customer relationships, Mansi Jewellers strives to make every purchase special.</p>
          </article>
          <article>
            <span>02</span>
            <h2>For life’s celebrations</h2>
            <p>From festive occasions and weddings to birthdays, anniversaries and everyday celebrations, the aim is to be part of the moments families cherish forever.</p>
          </article>
          <article>
            <span>03</span>
            <h2>Relationships across generations</h2>
            <p>What makes a family jewellery business special is not just the gold, diamonds or craftsmanship. It is the relationships built over generations, the trust earned through years of service and the happiness of seeing customers return with their loved ones.</p>
          </article>
        </section>

        <section className="story-page-end">
          <p className="eyebrow">YOUR IDEA, OUR CRAFT</p>
          <h2>Let’s make something meaningful.</h2>
          <button className="primary-button" type="button" onClick={startCustomDesignFromStory}>Create your keepsake <Icon name="arrow" /></button>
          <button className="story-return-link" type="button" onClick={returnToShop}>Return to the Mansi Jewellers shop</button>
        </section>

        <footer className="story-page-footer">
          <img className="footer-brand-logo" src={mansiLogo} alt="Mansi Jewellers" />
          <p>Fine jewellery for life’s beautiful moments.</p>
          <button type="button" onClick={returnToShop}>Shop Mansi Jewellers</button>
        </footer>
      </main>
    )
  }

  return (
    <main>
      <div className="announcement">
        <span>Complimentary insured delivery across India</span>
        <span className="announcement-right">Book an appointment</span>
      </div>
      <div className="market-clock-strip" aria-label="World clocks">
        {marketClockLocations.map(({ label, flag, timeZone }) => (
          <div className="market-clock" key={timeZone}>
            <span aria-hidden="true">{flag}</span>
            <span>{label}</span>
            <time>{formatClock(timeZone)}</time>
          </div>
        ))}
      </div>

      <header className="header">
        <button className="icon-button mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Open menu"><Icon name="menu" /></button>
        <nav className={menuOpen ? 'nav open' : 'nav'}>
          <a href="#collections" onClick={() => setMenuOpen(false)}>Collections</a>
          <a href="#new" onClick={() => setMenuOpen(false)}>New Arrivals</a>
          <a href={storyRouteHash} onClick={openStoryPage}>Our Story</a>
        </nav>
        <a className="brand" href="#" aria-label="Mansi Jewellers home">
          <span className="brand-ornament" aria-hidden="true">✦</span>
          <img className="brand-logo" src={mansiLogo} alt="Mansi Jewellers" />
          <span className="brand-ornament bottom" aria-hidden="true">✧</span>
        </a>
        <div className="header-actions">
          <button className="icon-button" aria-label="Search" onClick={() => setPanel('search')}><Icon name="search" /></button>
          <button className="icon-button desktop-user" aria-label="Account" onClick={() => setPanel('account')}><Icon name="user" /></button>
          <button className="icon-button bag-button" aria-label="Shopping bag" onClick={() => setPanel('cart')}>
            <Icon name="bag" />
            {cart.length > 0 && <span className="bag-count">{cart.length}</span>}
          </button>
        </div>
      </header>

      <section className="market-rates" aria-label="Live indicative bullion rates" aria-live="polite">
        <div className="market-rates-heading">
          <div>
            <p className="eyebrow">LIVE MARKET RATES</p>
            <h2>Gold &amp; silver spot board</h2>
          </div>
          <div className="market-rates-controls">
            <p className="market-rates-status">
              {metalRates
                ? `Rates as of ${new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', timeStyle: 'medium' }).format(metalRates.fetchedAt)} IST`
                : ratesLoading ? 'Fetching live rates…' : 'Live rates unavailable'}
            </p>
            <button type="button" className="market-rates-refresh" disabled={ratesLoading} onClick={() => setRateRefreshKey((key) => key + 1)}>
              {ratesLoading ? 'Refreshing…' : 'Refresh now'}
            </button>
          </div>
        </div>
        {metalRates && (
          <div className="market-rates-summary">
            <article><span>GOLD SPOT</span><strong>${formatPrice(metalRates.goldSpotUsd)}</strong><small>USD / troy oz</small></article>
            <article><span>USD / INR</span><strong>{formatPrice(metalRates.usdToInr)}</strong><small>exchange reference</small></article>
            <article><span>GOLD COST · 24K</span><strong>₹{formatPrice(metalRates.gold24k * 10)}</strong><small>INR / 10 g · spot estimate</small></article>
          </div>
        )}
        {metalRates ? (
          <div className="market-rates-table-wrap">
            <table className="market-rates-table">
              <thead><tr><th>Market reference</th><th>Buy estimate<br/><small>₹ / 10 g</small></th><th>Sell estimate<br/><small>₹ / 10 g</small></th></tr></thead>
              <tbody>
                {marketRateRows.map(({ name, ratePer10g }) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    <td>₹{formatPrice(ratePer10g)}</td>
                    <td>₹{formatPrice(ratePer10g)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="market-rates-empty" role={ratesLoading ? 'status' : 'alert'}>{ratesLoading ? 'Loading the latest indicative market prices.' : 'We couldn’t load live rates from the market source. Try refreshing when your connection is available.'}</p>}
        {ratesError && metalRates && <p className="market-rates-warning" role="status">Could not refresh rates; showing the last successful update.</p>}
        <p className="market-rates-note">Spot-based estimates only; buy and sell are shown at the same reference rate because no Mansi Jewellers dealer spread or BAV feed is connected. Local bullion premiums, taxes, duties, and making charges may differ. Market prices refresh every 15 minutes; clocks update every second.</p>
      </section>

      <section className="hero">
        <div className="hero-content">
          <p className="eyebrow">THE WEDDING EDIT · 2026</p>
          <h1>Jewels for your<br/><em>forever moments</em></h1>
          <p className="hero-copy">Thoughtfully crafted diamonds and gold, made to become part of your story.</p>
          <a className="primary-button" href="#collections">Explore the collection <Icon name="arrow" /></a>
        </div>
        <div className="hero-image" role="img" aria-label="Woman wearing elegant bridal jewellery" />
      </section>

      <section className="collections section" id="collections">
        <div className="section-heading">
          <div>
            <p className="eyebrow">CURATED FOR YOU</p>
            <h2>Shop by collection</h2>
          </div>
          <a className="text-link" href="#new">View all <Icon name="arrow" /></a>
        </div>
        <div className="collection-grid">
          {collections.map((collection) => (
            <a className="collection-card" href="#new" key={collection.name}>
              <img src={collection.image} alt={`${collection.name} jewellery collection`} />
              <div className="collection-overlay">
                <div><h3>{collection.name}</h3><p>{collection.count}</p></div>
                <span className="round-arrow"><Icon name="arrow" /></span>
              </div>
            </a>
          ))}
        </div>
      </section>

      <section className="products section" id="new">
        <div className="section-heading">
          <div>
            <p className="eyebrow">JUST ARRIVED</p>
            <h2>New favourites</h2>
          </div>
          <a className="text-link" href="#new">Discover more <Icon name="arrow" /></a>
        </div>
        <div className="product-grid">
          {products.map((product) => (
            <article className="product-card" key={product.name}>
              <div className="product-image">
                <img src={product.image} alt={product.name} />
                <button
                  className={favorites.includes(product.name) ? 'favorite active' : 'favorite'}
                  onClick={() => toggleFavorite(product.name)}
                  aria-label={`Favorite ${product.name}`}
                ><Icon name="heart" size={18} /></button>
              </div>
              <div className="product-info">
                <p>{product.category}</p>
                <h3>{product.name}</h3>
                <div className="product-bottom">
                  <strong>{product.price}</strong>
                  <button
                    className="add-button"
                      onClick={() => addToBag(product.name)}
                    aria-label={`Add ${product.name} to bag`}
                  >Add</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="custom-design">
        <div className="custom-design-copy">
          <p className="eyebrow">YOUR IDEA, OUR CRAFT</p>
          <h2>A one-of-a-kind<br/><em>begins with you.</em></h2>
          <p>Dreaming of a piece that feels unmistakably yours? Tell us what you have in mind, from the first sketch to the finishing detail.</p>
          <button className="primary-button" type="button" onClick={() => { setCustomError(''); setPanel('customize') }}>
            Customize your jewellery <Icon name="arrow" />
          </button>
          <span className="custom-note">Made with care. Made just for you.</span>
          <div className="ai-feature-links" aria-label="AI design tools">
            <button type="button" onClick={() => { setAiError(''); setPanel('assistant') }}><span>✦</span> Chat with our AI jeweller</button>
            <button type="button" onClick={() => { setAiError(''); setAiProjectName(''); setAiImagePrompt(''); setAiConceptImages({ photo: '', render3d: '' }); setPanel('image') }}><span>✧</span> Create a design project</button>
            <button type="button" onClick={() => { setAiError(''); setAiRecommendation(''); setPanel('recommendations') }}><span>✦</span> Find your perfect piece</button>
          </div>
        </div>
        <div className="custom-design-art" aria-hidden="true">
          <div className="custom-orbit orbit-one" />
          <div className="custom-orbit orbit-two" />
          <span className="custom-gem">✦</span>
          <span className="custom-spark spark-one">✧</span>
          <span className="custom-spark spark-two">✦</span>
          <span className="custom-art-caption">A little imagination<br/>goes a long way</span>
        </div>
      </section>

      <section className="story" id="story">
        <div className="story-image" role="img" aria-label="Jeweller crafting a piece by hand" />
        <div className="story-content">
          <p className="eyebrow">OUR CRAFT</p>
          <h2>Made slowly.<br/><em>Kept for generations.</em></h2>
          <p>Located in the heart of Mulund West, Mumbai, Mansi Jewellers celebrates the timeless connection between jewellery, family traditions and life’s precious moments.</p>
          <a className="secondary-button" href={storyRouteHash} onClick={openStoryPage}>Discover our story <Icon name="arrow" /></a>
        </div>
      </section>

      <section className="promise">
        <div><span>01</span><h3>Certified purity</h3><p>BIS hallmarking and transparent pricing.</p></div>
        <div><span>02</span><h3>Lifetime exchange</h3><p>Love it today, cherish it tomorrow.</p></div>
        <div><span>03</span><h3>Personal service</h3><p>Expert guidance, every step of the way.</p></div>
      </section>

      <footer>
        <div className="footer-brand">
          <div className="footer-brand-lockup">
            <img className="footer-brand-logo" src={mansiLogo} alt="Mansi Jewellers" />
            <p>Fine jewellery for life’s beautiful moments.</p>
          </div>
        </div>
        <div className="footer-links">
          <div><h4>Discover</h4><a href="#collections">Collections</a><a href="#new">New arrivals</a><a href={storyRouteHash} onClick={openStoryPage}>Our story</a></div>
          <div><h4>Help</h4><a href="#">Contact us</a><a href="#">Book appointment</a><a href="#">Shipping & returns</a></div>
        </div>
        <p className="copyright">© 2026 Mansi Jewellers</p>
      </footer>

      {panel && (
        <div className="panel-layer">
          <button className="panel-scrim" type="button" aria-label="Close panel" onClick={() => setPanel(null)} />
          <section className={`store-panel panel-${panel}`} role="dialog" aria-modal="true" aria-labelledby="panel-title">
            <header className="panel-header">
              <div>
                <p className="eyebrow">{panel === 'search' ? 'FIND YOUR FAVOURITE' : panel === 'cart' ? 'YOUR SELECTION' : panel === 'customize' ? 'YOUR IDEA, OUR CRAFT' : panel === 'assistant' ? 'MANSI DESIGN ATELIER' : panel === 'image' ? 'FROM IDEA TO DESIGN PROJECT' : panel === 'recommendations' ? 'CURATED WITH A LITTLE HELP FROM AI' : 'A MORE PERSONAL EXPERIENCE'}</p>
                <h2 id="panel-title">{panel === 'search' ? 'Search jewellery' : panel === 'cart' ? 'Your bag' : panel === 'customize' ? 'Create your keepsake' : panel === 'assistant' ? 'Meet your AI jeweller' : panel === 'image' ? 'Create a design project' : panel === 'recommendations' ? 'Find your perfect piece' : 'Your account'}</h2>
              </div>
              <button className="panel-close" type="button" aria-label="Close" onClick={() => setPanel(null)}>×</button>
            </header>

            {panel === 'search' && (
              <div className="panel-content">
                <label className="search-field">
                  <Icon name="search" />
                  <input autoFocus type="search" placeholder="Try rings, diamonds, earrings..." value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
                </label>
                <p className="panel-label">{searchQuery ? `${searchResults.length} MATCHING DESIGNS` : 'A FEW PIECES TO FALL FOR'}</p>
                <div className="search-results">
                  {searchResults.map((product) => (
                    <article className="search-result" key={product.name}>
                      <img src={product.image} alt="" />
                      <div><p>{product.category}</p><h3>{product.name}</h3><strong>{product.price}</strong></div>
                      <button type="button" aria-label={`Add ${product.name} to bag`} onClick={() => addToBag(product.name)}>Add</button>
                    </article>
                  ))}
                  {searchResults.length === 0 && <p className="empty-message">No pieces found. Try “gold”, “rings”, or “diamonds”.</p>}
                </div>
              </div>
            )}

            {panel === 'cart' && (
              <div className="panel-content">
                {cart.length === 0 ? (
                  <div className="empty-state">
                    <span className="empty-icon"><Icon name="bag" size={28} /></span>
                    <h3>Your bag is waiting for something special.</h3>
                    <p>Explore handcrafted pieces made to be treasured.</p>
                    <button className="primary-button" type="button" onClick={() => { setPanel(null); document.getElementById('new')?.scrollIntoView({ behavior: 'smooth' }) }}>Explore new arrivals <Icon name="arrow" /></button>
                  </div>
                ) : (
                  <>
                    <div className="cart-items">
                      {cart.map((name, index) => {
                        const product = products.find((item) => item.name === name)
                        if (!product) return null
                        return (
                          <article className="cart-item" key={`${name}-${index}`}>
                            <img src={product.image} alt="" />
                            <div><p>{product.category}</p><h3>{product.name}</h3><strong>{product.price}</strong></div>
                            <button type="button" aria-label={`Remove ${product.name}`} onClick={() => setCart((items) => items.filter((_, itemIndex) => itemIndex !== index))}>Remove</button>
                          </article>
                        )
                      })}
                    </div>
                    <div className="cart-summary">
                      <div><span>Subtotal</span><strong>₹{cartTotal.toLocaleString('en-IN')}</strong></div>
                      <p>Complimentary insured delivery across India.</p>
                      <button className="primary-button" type="button" onClick={() => showNotice('Online payments are not enabled yet. Please contact Mansi Jewellers to complete your purchase.')}>Checkout <Icon name="arrow" /></button>
                    </div>
                  </>
                )}
              </div>
            )}

            {panel === 'account' && (
              <div className="panel-content account-content">
                {authLoading ? (
                  <p role="status">Checking your account…</p>
                ) : accountUser ? (
                  <>
                    {accountUser.photoURL
                      ? <img className="account-avatar" src={accountUser.photoURL} alt="" />
                      : <span className="account-emblem"><Icon name="user" size={30} /></span>}
                    <h3>Welcome{accountUser.displayName ? `, ${accountUser.displayName.split(' ')[0]}` : ' back'}.</h3>
                    <p className="account-email">{accountUser.email}</p>
                    <div className="account-signed-in">SIGNED IN SECURELY</div>
                    <button className="secondary-button account-signout" type="button" disabled={authBusy} onClick={handleSignOut}>
                      {authBusy ? 'Signing out…' : 'Sign out'}
                    </button>
                  </>
                ) : (
                  <>
                    <span className="account-emblem"><Icon name="user" size={30} /></span>
                    <h3>A little more personal.</h3>
                    <p>Sign in securely to your Mansi Jewellers account.</p>
                    <div className="account-providers">
                      <button className="provider-button" type="button" disabled={authBusy} onClick={() => handleSignIn('google')}>
                        <span className="google-mark" aria-hidden="true">G</span>
                        {authBusy ? 'Connecting…' : 'Continue with Google'}
                      </button>
                      <button className="provider-button" type="button" disabled={authBusy} onClick={() => handleSignIn('apple')}>
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.37 12.2c.02 2.2 1.94 2.93 1.96 2.94-.02.05-.3 1.04-1.01 2.06-.61.88-1.25 1.76-2.25 1.78-.99.02-1.3-.57-2.43-.57-1.13 0-1.48.55-2.42.59-.97.04-1.71-.95-2.33-1.82-1.27-1.8-2.24-5.08-.94-7.3.65-1.1 1.81-1.8 3.06-1.82.96-.02 1.86.64 2.44.64.58 0 1.67-.79 2.82-.67.48.02 1.82.19 2.69 1.45-.07.04-1.6.93-1.59 2.72ZM14.52 5.96c.51-.62.85-1.48.76-2.34-.74.03-1.64.49-2.17 1.11-.48.55-.9 1.43-.79 2.27.83.06 1.68-.42 2.2-1.04Z"/></svg>
                        {authBusy ? 'Connecting…' : 'Continue with Apple'}
                      </button>
                    </div>
                    {!authConfigured && <p className="auth-setup-hint">Sign-in setup is not finished yet. Add the Firebase settings to enable these buttons.</p>}
                    {authError && <p className="auth-error" role="alert">{authError}</p>}
                    <a className="account-story-link" href={storyRouteHash} onClick={openStoryPage}>Discover our story <Icon name="arrow" /></a>
                  </>
                )}
                {accountUser && authError && <p className="auth-error" role="alert">{authError}</p>}
              </div>
            )}

            {panel === 'customize' && (
              <form className="panel-content custom-form" onSubmit={shareCustomRequest}>
                <p className="custom-form-intro">Tell us a little about the piece you’re imagining. Your brief can be shared from your device; it won’t be sent directly to the store yet.</p>
                <label>Your name<input name="name" autoComplete="name" placeholder="How should we address you?" required maxLength={80} /></label>
                <label>Best way to reach you<input name="contact" autoComplete="email" placeholder="Email or phone number" required maxLength={120} /></label>
                <label>What would you love to create?
                  <select name="style" defaultValue="" required>
                    <option value="" disabled>Select a jewellery type</option>
                    <option>Ring</option>
                    <option>Necklace</option>
                    <option>Earrings</option>
                    <option>Bracelet or bangle</option>
                    <option>Bridal set</option>
                    <option>Something else</option>
                  </select>
                </label>
                <label>Tell us about your design<textarea name="details" placeholder="Metal, stones, occasion, inspiration, or a detail that matters to you..." rows="4" required maxLength={1000} value={customDesignDetails} onChange={(event) => setCustomDesignDetails(event.target.value)} /></label>
                <p className="custom-form-note">No payment or order is placed by sending this design brief.</p>
                {customError && <p className="auth-error" role="alert">{customError}</p>}
                <button className="primary-button custom-submit" type="submit">Share my design brief <Icon name="arrow" /></button>
              </form>
            )}

            {panel === 'assistant' && (
              <div className="panel-content ai-panel">
                <p className="ai-disclaimer">Your AI design companion can help shape an idea. A Mansi jeweller confirms materials, feasibility, and final pricing.</p>
                {(!firebaseApp || !appCheckConfigured) && <p className="ai-setup-note">{!firebaseApp ? 'Add the Firebase web app settings and enable Firebase AI Logic to use the AI features.' : 'Firebase App Check is required here. Register this web app with Fraud Defense (reCAPTCHA Enterprise), then add its site key to .env.local.'}</p>}
                <div className="ai-chat-log" aria-live="polite">
                  {aiChatMessages.map((message, index) => (
                    <article className={`ai-message ${message.role}`} key={`${message.role}-${index}`}>
                      <p>{message.text}</p>
                      {message.role === 'model' && index > 0 && <button type="button" onClick={() => { setCustomDesignDetails(message.text); setPanel('customize') }}>Use this in my design brief <Icon name="arrow" size={15} /></button>}
                    </article>
                  ))}
                  {aiLoading && <p className="ai-loading" role="status">Thinking through your design…</p>}
                </div>
                <form className="ai-chat-form" onSubmit={sendAiMessage}>
                  <input aria-label="Message the AI jeweller" value={aiChatInput} onChange={(event) => setAiChatInput(event.target.value)} placeholder="Tell me what you're imagining..." maxLength={800} />
                  <button type="submit" disabled={!aiChatInput.trim() || aiLoading} aria-label="Send message"><Icon name="arrow" /></button>
                </form>
                {aiError && <p className="auth-error" role="alert">{aiError}</p>}
              </div>
            )}

            {panel === 'image' && (
              <div className="panel-content ai-panel">
                <p className="ai-disclaimer">Describe your piece, name the project, and generate a studio photo and/or a 3D-style design render. These are AI concept images, not confirmed products or interactive CAD models.</p>
                {(!firebaseApp || !appCheckConfigured) && <p className="ai-setup-note">{!firebaseApp ? 'Add the Firebase web app settings and enable Firebase AI Logic to use the AI features.' : 'Firebase App Check is required here. Register this web app with Fraud Defense (reCAPTCHA Enterprise), then add its site key to .env.local.'}</p>}
                <form className="ai-request-form" onSubmit={requestAiConcept}>
                  <label>Project name<input value={aiProjectName} onChange={(event) => setAiProjectName(event.target.value)} placeholder="e.g. Mum’s anniversary ring" maxLength={60} /></label>
                  <label>Describe your piece<textarea value={aiImagePrompt} onChange={(event) => { setAiImagePrompt(event.target.value); setAiConceptImages({ photo: '', render3d: '' }) }} placeholder="A vintage rose-gold ring with an emerald centre stone and delicate floral engraving..." rows="4" required maxLength={500} disabled={aiLoading} /></label>
                  <div className="ai-generate-actions">
                    <button className="primary-button" type="submit" name="renderStyle" value="photo" disabled={aiLoading}>{aiImageLoadingStyle === 'photo' ? 'Creating photo…' : 'Create photo view'}</button>
                    <button className="secondary-button" type="submit" name="renderStyle" value="render3d" disabled={aiLoading}>{aiImageLoadingStyle === 'render3d' ? 'Creating 3D view…' : 'Create 3D-style view'}</button>
                  </div>
                </form>
                {Object.values(aiConceptImages).some(Boolean) && (
                  <article className="ai-project">
                    <header className="ai-project-heading">
                      <p className="panel-label">DESIGN PROJECT</p>
                      <h3>{aiProjectName.trim() || 'Untitled jewellery design'}</h3>
                      <p>{aiImagePrompt.trim()}</p>
                    </header>
                    <div className="ai-project-views">
                      {[
                        { key: 'photo', label: 'Studio photo' },
                        { key: 'render3d', label: '3D-style render' },
                      ].filter(({ key }) => aiConceptImages[key]).map(({ key, label }) => (
                        <figure className="ai-project-view" key={key}>
                          <img src={aiConceptImages[key]} alt={`${label} of ${aiProjectName.trim() || 'the jewellery design'}`} />
                          <figcaption>{label}</figcaption>
                          <a className="ai-project-download" href={aiConceptImages[key]} download={`mansi-${key}-${(aiProjectName.trim() || 'design').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`}>Download image</a>
                        </figure>
                      ))}
                    </div>
                    <p className="ai-project-note">Concept only—Mansi Jewellers will confirm the final design, materials, and feasibility.</p>
                  </article>
                )}
                {aiLoading && <p className="ai-loading" role="status">{aiImageLoadingStyle === 'render3d' ? 'Creating your 3D-style concept view…' : 'Creating your studio photo concept…'} This may take a little while.</p>}
                {aiError && <p className="auth-error" role="alert">{aiError}</p>}
              </div>
            )}

            {panel === 'recommendations' && (
              <div className="panel-content ai-panel">
                <p className="ai-disclaimer">Share what you’re shopping for and the AI will suggest matches from the pieces currently shown in our sample collection.</p>
                {(!firebaseApp || !appCheckConfigured) && <p className="ai-setup-note">{!firebaseApp ? 'Add the Firebase web app settings and enable Firebase AI Logic to use the AI features.' : 'Firebase App Check is required here. Register this web app with Fraud Defense (reCAPTCHA Enterprise), then add its site key to .env.local.'}</p>}
                <form className="ai-request-form" onSubmit={requestAiRecommendation}>
                  <label>What are you looking for?<textarea value={aiPreference} onChange={(event) => setAiPreference(event.target.value)} placeholder="A meaningful anniversary gift, gold-toned, under ₹70,000..." rows="3" required maxLength={500} /></label>
                  <button className="primary-button custom-submit" type="submit" disabled={aiLoading}>{aiLoading ? 'Finding a thoughtful match…' : 'Suggest pieces'} <Icon name="arrow" /></button>
                </form>
                {aiRecommendation && <article className="ai-recommendation"><p className="panel-label">A FEW THOUGHTFUL MATCHES</p><p>{aiRecommendation}</p></article>}
                {aiError && <p className="auth-error" role="alert">{aiError}</p>}
              </div>
            )}
          </section>
        </div>
      )}

      {notice && (
        <div className="toast" role="status" aria-live="polite">
          <span className="toast-check">✓</span>
          <span>{notice}</span>
          {notice.includes('added to your bag') && <button type="button" onClick={() => { setNotice(''); setPanel('cart') }}>View bag</button>}
          <button className="toast-close" type="button" aria-label="Dismiss notification" onClick={() => setNotice('')}>×</button>
        </div>
      )}

      <nav className="bottom-nav" aria-label="Mobile navigation">
        <a className="active" href="#"><Icon name="home" size={19}/><span>Home</span></a>
        <a href="#collections"><Icon name="grid" size={19}/><span>Collections</span></a>
        <button type="button" aria-label="Search" onClick={() => setPanel('search')}><Icon name="search" size={19}/><span>Search</span></button>
        <button type="button" aria-label={`Shopping bag, ${cart.length} items`} onClick={() => setPanel('cart')}><Icon name="bag" size={19}/><span>Bag{cart.length > 0 ? ` (${cart.length})` : ''}</span></button>
      </nav>
    </main>
  )
}

export default App
