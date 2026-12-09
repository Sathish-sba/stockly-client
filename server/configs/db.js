import mongoose from 'mongoose'
import dns from 'node:dns/promises';
dns.setServers(["1.1.1.1", "8.8.8.8"]);
const connectDB = async () => {
  const uri = process.env.MONGODB_URI
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is required')
  }

  const dnsServers = process.env.DNS_SERVERS
    ?.split(',')
    .map((server) => server.trim())
    .filter(Boolean)

  if (dnsServers?.length) setServers(dnsServers)

  try {
    await mongoose.connect(uri, {
      dbName: process.env.MONGODB_DB || 'inventory_management',
    })
  } catch (error) {
    if (error.code === 'ECONNREFUSED' && error.syscall === 'querySrv') {
      throw new Error(
        'MongoDB Atlas SRV DNS lookup failed. Check your network DNS, or set DNS_SERVERS in server/.env to a resolver available on your network.',
        { cause: error }
      )
    }
    throw error
  }

  console.log('Database connected successfully')
}

export default connectDB
