
// import axios from 'axios';

// const apiClient = axios.create({
//   baseURL: process.env.NEXT_PUBLIC_API_URL, // Make sure this environment variable is set
//   timeout: 10000, // Adjust the timeout as needed
// });

// // Request interceptor to add Authorization header if token exists
// apiClient.interceptors.request.use(
//   (config) => {
//     // Ensure this code runs on the client side
//     if (typeof window !== 'undefined') {
//       const token = localStorage.getItem('token');
//       if (token) {
//         config.headers = config.headers || {};
//         config.headers.Authorization = `Bearer ${token}`;
//       }
//     }
//     return config;
//   },
//   (error) => Promise.reject(error)
// );

// export default apiClient;
