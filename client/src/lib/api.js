
import axios from 'axios';

// Backend URL
const API_URL = import.meta.env.DEV
  ? 'http://localhost:3000/api'
  : 'https://stockly-i6hn.onrender.com/api';

// Axios instance
const api = axios.create({
  baseURL: API_URL,
});

// Get admin token
export const getToken = () => {
  return sessionStorage.getItem('stockly_admin_token');
};

// Attach token automatically
api.interceptors.request.use((config) => {
  const token = getToken();

  if (token && !config.url.includes('/admin/login')) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Admin Login
export const loginAdmin = async (email, password) => {
  try {
    const { data } = await api.post('/admin/login', {
      email,
      password,
    });
    if (!data.token) {
      throw new Error('Admin token not received');
    }
    sessionStorage.setItem('stockly_admin_token', data.token);
    return data;

  } catch (error) {
    console.log('Login Error:', error.message);
    throw error;
  }
};

const normalizeProduct = (product) => {
  if (!product || typeof product !== 'object') return null
  const id = product._id ?? product.id
  if (id === undefined || id === null) return null
  return {
    ...product,
    _id: String(id),
    price: Number(product.price),
    quantity: Number(product.quantity),
  }
}

const productFromResponse = (payload) =>
  normalizeProduct(payload?.product ?? payload?.data?.product ?? payload?.data ?? payload)

const productsFromResponse = (payload) => {
  const products = payload?.products ?? payload?.data?.products ?? payload?.data ?? payload
  return Array.isArray(products) ? products.map(normalizeProduct).filter(Boolean) : []
}

// Get all products
export const getProducts = async () => {
  try {
    const { data } = await api.get('/products');
    return productsFromResponse(data);
  } catch (error) {
    console.log(error.message);
    throw error;
  }
};

// Get single product
export const getProduct = async (_id) => {
  try {
    const { data } = await api.get(`/products/${_id}`);
    const product = productFromResponse(data)
    if (!product) throw new Error('Unexpected response from the server')
    return product
  } catch (error) {
    console.log('Get Product Error:', error.response?.data?.message || error.message);
    throw error;
  }
};

// Create product
export const createProduct = async (product) => {
  try {
    const { data } = await api.post('/products', product);
    const created = productFromResponse(data)
    if (!created) throw new Error('The server did not return the created product')
    return created
  } catch (error) {
    console.log('Create Product Error:', error.response?.data?.message || error.message);
    throw error;
  }
};

// Upload product image
export const uploadProductImage = async (file) => {
  try {
    const formData = new FormData();
    formData.append('image', file);
    const { data } = await api.post('/products/upload-image', formData);
    return data.imageUrl;
  } catch (error) {
    console.log('Image Upload Error:', error.response?.data?.message || error.message);
    throw error;
  }
};

// Update product
export const updateProduct = async (_id, product) => {
  try {
    const { data } = await api.put(`/products/${_id}`, product);
    const updated = productFromResponse(data)
    return updated || getProduct(_id)
  } catch (error) {
    console.log('Update Product Error:', error.response?.data?.message || error.message);
    throw error;
  }
};

// Delete product
export const deleteProduct = async (_id) => {
  try {
    const { data } = await api.delete(`/products/${_id}`);
    return data;
  } catch (error) {
    console.log('Delete Product Error:', error.response?.data?.message || error.message);
    throw error;
  }
};

// Admin Logout
export const logoutAdmin = () => {
  sessionStorage.removeItem('stockly_admin_token');
};
