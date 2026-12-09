import { productImages, dummyProducts } from '../assets/assets'

export { productImages }

// Accepts a bundled image name (e.g. "apple_image") or an http(s) link
export const resolveImage = (value) => {
  if (!value) return ''
  if (/^https?:\/\//i.test(value)) return value
  return productImages[value] || ''
}

// Ready-made products built from your dummyProducts (name, category, price, image)
const keyByUrl = Object.fromEntries(Object.entries(productImages).map(([k, v]) => [v, k]))

export const sampleProducts = dummyProducts.map((p) => ({
  name: p.name,
  category: p.category,
  price: p.offerPrice,
  description: p.description.join('. '),
  imageUrl: keyByUrl[p.image[0]] || '',
}))