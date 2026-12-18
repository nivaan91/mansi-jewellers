const TROY_OUNCE_IN_GRAMS = 31.1034768

async function fetchJson(url, signal) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!response.ok) {
    throw new Error(`Market rate request failed (${response.status}).`)
  }

  return response.json()
}

export async function fetchIndicativeMetalRates(signal) {
  const [gold, silver, exchange] = await Promise.all([
    fetchJson('https://api.gold-api.com/price/XAU', signal),
    fetchJson('https://api.gold-api.com/price/XAG', signal),
    fetchJson('https://open.er-api.com/v6/latest/USD', signal),
  ])
  const usdToInr = Number(exchange.rates?.INR)
  const goldUsdPerOunce = Number(gold.price)
  const silverUsdPerOunce = Number(silver.price)

  if (![usdToInr, goldUsdPerOunce, silverUsdPerOunce].every((value) => Number.isFinite(value) && value > 0)) {
    throw new Error('The market rate source returned invalid pricing data.')
  }

  return {
    goldSpotUsd: goldUsdPerOunce,
    usdToInr,
    gold24k: (goldUsdPerOunce * usdToInr) / TROY_OUNCE_IN_GRAMS,
    gold22k: (goldUsdPerOunce * usdToInr * (22 / 24)) / TROY_OUNCE_IN_GRAMS,
    silver999: (silverUsdPerOunce * usdToInr) / TROY_OUNCE_IN_GRAMS,
    fetchedAt: new Date(),
  }
}
