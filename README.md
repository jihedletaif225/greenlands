# Greenlands 🌿

Greenlands is a modern e-commerce platform built with a focus on performance, scalability, and developer experience. It features a robust Next.js frontend, a powerful Django backend, and a seamless affiliate system.

## 🚀 Tech Stack

- **Frontend**: [Next.js](https://nextjs.org/) (App Router, TypeScript, Tailwind CSS, Lucide React, Shadcn UI)
- **Backend**: [Django](https://www.djangoproject.com/) (REST Framework, PostgreSQL)
- **Containerization**: [Docker](https://www.docker.com/) & [Docker Compose](https://docs.docker.com/compose/)
- **Storage**: [Cloudinary](https://cloudinary.com/) (Media management)
- **Payments**: [Stripe](https://stripe.com/) (Integration ready)
- **Proxy/Web Server**: [Nginx](https://www.nginx.com/)

## 📂 Project Structure

```text
greenlands/
├── backend/          # Django Backend API
│   ├── apps/         # Custom Django apps (products, orders, affiliates, users)
│   ├── config/       # Core project settings
│   └── static/       # Static assets for admin and API
├── frontend/         # Next.js Frontend
│   ├── src/          # Source code
│   │   ├── app/      # App Router (pages and layouts)
│   │   ├── components/ # Shared UI components
│   │   ├── lib/      # Utility functions and shared logic
│   │   └── config/   # Frontend configuration
├── nginx/            # Nginx configuration (local and production)
├── docker-compose.yml # Main Docker orchestration file
└── .env.example      # Template for environment variables
```

## ✨ Features

- **Storefront**: High-performance e-commerce browsing experience.
- **Product Management**: Support for categories, brands, variants (color, size), and stock tracking.
- **User Authentication**: Secure auth with JWT and Google integration.
- **Affiliate Program**: Integrated affiliate referral system with commission tracking.
- **Orders & Payments**: Comprehensive order lifecycle management with Stripe support.
- **Responsive Design**: Optimized for mobile, tablet, and desktop.
- **Micro-animations**: Enhanced UX with smooth transitions and interactions.

## 🛠️ Getting Started

### Prerequisites

- **Docker** and **Docker Compose** installed.
- (Optional) **Node.js** (v20+) and **Python** (3.11+) if running services locally.

### Installation

1.  **Clone the repository**:
    ```bash
    git clone <repository-url>
    cd greenlands
    ```

2.  **Environment Variables**:
    Copy `.env.example` to `.env.docker` and update the values:
    ```bash
    cp .env.example .env.docker
    ```

3.  **Launch with Docker Compose**:
    ```bash
    docker-compose up --build
    ```

4.  **Access the applications**:
    - **Frontend**: [http://localhost](http://localhost) (via Nginx proxy) or [http://localhost:3000](http://localhost:3000) (direct)
    - **Backend API**: [http://localhost:8000/api](http://localhost:8000/api)
    - **Admin Interface**: [http://localhost:8000/admin](http://localhost:8000/admin)

## 📖 Related Documentation

- [Frontend README](frontend/README.md)
- [Backend Documentation](backend/docs/)

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request or open an issue.

## 📄 License

This project is licensed under the [MIT License](LICENSE).
