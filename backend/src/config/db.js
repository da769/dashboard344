import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis

export const prisma =
  globalForPrisma.prisma ?? new PrismaClient({
    log: ['warn', 'error']
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}



export async function connectDatabase() {
  await prisma.$connect()
  console.log('PostgreSQL database connected successfully')
}

export async function disconnectDatabase() {
  await prisma.$disconnect()
  console.log('PostgreSQL database disconnected')
}




// import { PrismaClient } from '@prisma/client'

// export const prisma = new PrismaClient()
