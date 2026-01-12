# Use the Alpine version of the Node.js image
FROM node:22-alpine

# Set the working directory
WORKDIR /app/frontend/

# First copy package.json and package-lock.json
COPY package*.json .

# Install dependencies
RUN npm install

# Copy all source code to the working directory
COPY . .

# Build the application
RUN npm run build

# Next.js listens on port 3000 by default
EXPOSE 3000

# Run in production mode for better performance
CMD ["npm", "start"]