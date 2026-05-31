/**
 * local server entry file, for local development
 */
import { createServer } from 'http'
import app from './app.js'
import { DigitalTwinWSServer } from './services/WebSocketServer.js'

const PORT = process.env.PORT || 3001

const server = createServer(app)

const wsServer = new DigitalTwinWSServer(server)
wsServer.start()

server.listen(PORT, () => {
  console.log(`HTTP Server ready on port ${PORT}`)
  console.log(`WebSocket Server ready on ws://localhost:${PORT}/ws`)
})

process.on('SIGTERM', () => {
  console.log('SIGTERM signal received')
  wsServer.stop()
  server.close(() => {
    console.log('Server closed')
    process.exit(0)
  })
})

process.on('SIGINT', () => {
  console.log('SIGINT signal received')
  wsServer.stop()
  server.close(() => {
    console.log('Server closed')
    process.exit(0)
  })
})

export default app
