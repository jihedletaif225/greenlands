
import ContactForm from '@/components/ContactForm';
import { FaPhone, FaEnvelope, FaClock, FaFacebook, FaInstagram, FaTwitter } from 'react-icons/fa'; // Assuming you use a library like react-icons

export default function ContactUsPage() {
  return (
    <div className="container mx-auto py-12 px-4">
      <h1 className="text-4xl font-bold text-center mb-8">Contact Us</h1>

      <p className="text-center text-lg text-gray-600 mb-12">
        We're here to help! Whether you have a question about an order, need assistance, or just want to say hello, feel free to reach out.
      </p>

      {/* Contact Info Section */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
        {/* Phone Number */}
        <div className="flex items-center space-x-4">
          <FaPhone className="text-3xl text-brand-primary" />
          ...
          <div>
            <h3 className="text-xl font-semibold">Phone Number</h3>
            <p className="text-gray-700">+216 23 456 789</p>
          </div>
        </div>

        {/* Email Address */}
        <div className="flex items-center space-x-4">
          <FaEnvelope className="text-3xl text-red-500" />
          <div>
            <h3 className="text-xl font-semibold">Email Address</h3>
            <p className="text-gray-700">support@yourbrand.tn</p>
          </div>
        </div>

        {/* Business Hours */}
        <div className="flex items-center space-x-4">
          <FaClock className="text-3xl text-blue-500" />
          <div>
            <h3 className="text-xl font-semibold">Business Hours</h3>
            <p className="text-gray-700">Mon - Fri: 9:00 AM - 6:00 PM</p>
            <p className="text-gray-700">Sat: 10:00 AM - 4:00 PM</p>
            <p className="text-gray-700">Sun: Closed</p>
          </div>
        </div>
      </div>

      {/* Contact Form Section */}
      <div className="bg-white shadow-lg rounded-lg p-8" suppressHydrationWarning>
        <h2 className="text-3xl font-bold mb-6 text-center">Send Us a Message</h2>
        <ContactForm />
      </div>

      {/* Social Media Links Section */}
      <div className="text-center mt-12">
        <h2 className="text-3xl font-bold mb-4">Follow Us</h2>
        <div className="flex justify-center space-x-6">
          <a href="https://facebook.com/yourbrand" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 transition-colors">
            <FaFacebook className="text-4xl" />
          </a>
          <a href="https://instagram.com/yourbrand" target="_blank" rel="noopener noreferrer" className="text-pink-600 hover:text-pink-800 transition-colors">
            <FaInstagram className="text-4xl" />
          </a>
          <a href="https://twitter.com/yourbrand" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-600 transition-colors">
            <FaTwitter className="text-4xl" />
          </a>
        </div>
      </div>

    </div>
  );
}