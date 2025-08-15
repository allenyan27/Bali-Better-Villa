# Property Management System

A comprehensive property management system built with Express.js and Neon PostgreSQL database. This system manages properties, bookings, galleries, invoices, and areas with full CRUD operations.

## 🚀 Features

- **Area Management**: Organize properties by geographical areas
- **Property Management**: Complete property details with images, amenities, and specifications
- **Gallery Management**: Multiple images per property with ordering system
- **Booking System**: Handle reservations with status tracking
- **Invoice Management**: Automated billing and payment tracking
- **RESTful API**: Well-structured API endpoints with proper error handling
- **Database Relations**: Fully normalized database with foreign key constraints
- **Pagination**: Built-in pagination for all list endpoints
- **Search & Filtering**: Advanced search and filtering capabilities

## 📋 Tech Stack

- **Backend**: Express.js (Node.js)
- **Database**: Neon PostgreSQL
- **File Extension**: .mjs (ES Modules)
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Joi
- **Security**: Helmet, CORS
- **Logging**: Morgan

## 📁 Project Structure

```
property-management-system/
├── src/
│   ├── config/           # Database and app configuration
│   ├── models/           # Database models (Area, Property, Gallery, Booking, Invoice)
│   ├── controllers/      # Business logic controllers
│   ├── routes/           # API routes
│   ├── middleware/       # Custom middleware (auth, validation, error handling)
│   ├── utils/            # Utility functions and helpers
│   └── app.mjs          # Express app configuration
├── migrations/           # Database migration files
├── seeds/               # Database seed files
├── tests/               # Test files
├── server.mjs           # Application entry point
├── package.json
└── README.md
```

## 🛠️ Installation & Setup

### Prerequisites

- Node.js (v18.0.0 or higher)
- Neon PostgreSQL database account
- npm or yarn package manager

### 1. Clone the Repository

```bash
git clone <repository-url>
cd property-management-system
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Configuration

Create a `.env` file in the root directory and configure the following variables:

```bash
# Server Configuration
PORT=3000
NODE_ENV=development

# Neon Database Configuration
DATABASE_URL=postgresql://username:password@hostname:5432/database_name

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d

# CORS Configuration
CORS_ORIGIN=http://localhost:3000
```

### 4. Database Setup

Run the database migrations to create all necessary tables:

```bash
# Create tables manually by running the SQL files in migrations/ folder
# Or implement a migration runner if needed
```

### 5. Start the Application

```bash
# Development mode
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:3000`

## 📊 Database Schema

### Areas Table
- `id` (Primary Key)
- `name` (Unique)
- `slug` (Unique, URL-friendly)
- `created_at`, `updated_at`

### Properties Table
- `id` (Primary Key)
- `name`, `slug` (Unique)
- `description` (JSONB)
- `meta_title`, `meta_description`
- `image` (Featured image)
- `max_guest`, `bedroom`, `bathroom`
- `area_id` (Foreign Key → Areas)
- `amenities` (Array)
- `is_active` (Boolean)
- `created_at`, `updated_at`

### Galleries Table
- `id` (Primary Key)
- `property_id` (Foreign Key → Properties)
- `image` (Image URL)
- `display_order` (Integer)
- `alt_text`, `is_active`
- `created_at`, `updated_at`

### Bookings Table
- `id` (Primary Key)
- `booking_id` (Unique reference: BBV123ABC)
- `property_id` (Foreign Key → Properties)
- `start_date`, `end_date`, `nights`
- `first_name`, `last_name`, `email`, `phone`
- `adults`, `children`
- `message`, `special_requests`
- `status` (Pending, Confirmed, Approved, Canceled, Completed)
- `total_amount`, `currency`
- `created_at`, `updated_at`

### Invoices Table
- `id` (Primary Key)
- `invoice_number` (Unique: INV-2024-123456)
- `booking_id` (Foreign Key → Bookings)
- `subtotal`, `tax_amount`, `tax_rate`
- `discount_amount`, `total_amount`
- `currency`, `payment_status`
- `payment_method`, `payment_date`
- `due_date`, `invoice_date`
- `notes`
- `created_at`, `updated_at`

## 🔗 API Endpoints

### Areas
- `GET /api/areas` - Get all areas with pagination
- `GET /api/areas/stats` - Get area statistics
- `GET /api/areas/:id` - Get area by ID
- `GET /api/areas/slug/:slug` - Get area by slug
- `POST /api/areas` - Create new area
- `PUT /api/areas/:id` - Update area
- `DELETE /api/areas/:id` - Delete area

### Properties
- `GET /api/properties` - Get all properties with filters
- `GET /api/properties/:id` - Get property by ID
- `GET /api/properties/slug/:slug` - Get property by slug
- `GET /api/properties/available` - Get available properties for booking
- `POST /api/properties` - Create new property
- `PUT /api/properties/:id` - Update property
- `DELETE /api/properties/:id` - Soft delete property

### Galleries
- `GET /api/galleries` - Get all gallery images
- `GET /api/galleries/property/:propertyId` - Get images for specific property
- `GET /api/galleries/:id` - Get gallery image by ID
- `POST /api/galleries` - Upload new image
- `POST /api/galleries/bulk` - Bulk upload images
- `PUT /api/galleries/:id` - Update gallery image
- `PUT /api/galleries/reorder` - Reorder images
- `DELETE /api/galleries/:id` - Delete gallery image

### Bookings
- `GET /api/bookings` - Get all bookings with filters
- `GET /api/bookings/:id` - Get booking by ID
- `GET /api/bookings/reference/:bookingId` - Get booking by booking ID
- `GET /api/bookings/guest/:email` - Get bookings by guest email
- `GET /api/bookings/upcoming` - Get upcoming bookings
- `GET /api/bookings/stats` - Get booking statistics
- `POST /api/bookings` - Create new booking
- `POST /api/bookings/check-availability` - Check property availability
- `PUT /api/bookings/:id` - Update booking
- `PUT /api/bookings/:id/status` - Update booking status
- `DELETE /api/bookings/:id` - Delete booking

### Invoices
- `GET /api/invoices` - Get all invoices with filters
- `GET /api/invoices/:id` - Get invoice by ID
- `GET /api/invoices/number/:invoiceNumber` - Get invoice by number
- `GET /api/invoices/booking/:bookingId` - Get invoice by booking ID
- `GET /api/invoices/overdue` - Get overdue invoices
- `GET /api/invoices/stats` - Get invoice statistics
- `GET /api/invoices/revenue-report` - Get revenue report
- `GET /api/invoices/:id/pdf` - Get invoice PDF data
- `POST /api/invoices` - Create new invoice
- `PUT /api/invoices/:id` - Update invoice
- `PUT /api/invoices/:id/payment` - Update payment status
- `DELETE /api/invoices/:id` - Delete invoice

## 📝 API Usage Examples

### Create a New Area
```bash
curl -X POST http://localhost:3000/api/areas \
  -H "Content-Type: application/json" \
  -d '{"name": "Downtown"}'
```

### Create a New Property
```bash
curl -X POST http://localhost:3000/api/properties \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Luxury Beach Villa",
    "description": {"overview": "Beautiful villa with ocean view"},
    "metaTitle": "Luxury Beach Villa - Ocean View",
    "metaDescription": "Experience luxury at our beautiful beach villa",
    "image": "/images/villa-main.jpg",
    "maxGuest": 8,
    "areaId": 1,
    "bedroom": 4,
    "bathroom": 3,
    "amenities": ["WiFi", "Pool", "Beach Access", "Kitchen"]
  }'
```

### Create a Booking
```bash
curl -X POST http://localhost:3000/api/bookings \
  -H "Content-Type: application/json" \
  -d '{
    "propertyId": 1,
    "startDate": "2024-12-25",
    "endDate": "2024-12-30",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "phone": "+1234567890",
    "adults": 2,
    "children": 1,
    "message": "Looking forward to our stay!"
  }'
```

### Check Property Availability
```bash
curl -X POST http://localhost:3000/api/bookings/check-availability \
  -H "Content-Type: application/json" \
  -d '{
    "propertyId": 1,
    "startDate": "2024-12-25",
    "endDate": "2024-12-30"
  }'
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## 📦 Available Scripts

- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm test` - Run test suite
- `npm run migrate` - Run database migrations
- `npm run seed` - Seed database with sample data

## 🔒 Security Features

- **Helmet.js**: Sets various HTTP headers for security
- **CORS**: Configurable cross-origin resource sharing
- **Input Validation**: Joi validation for all inputs
- **SQL Injection Prevention**: Parameterized queries
- **Error Handling**: Comprehensive error handling middleware
- **Rate Limiting**: Can be easily added for API protection

## 🚀 Deployment

### Environment Variables for Production
```bash
NODE_ENV=production
PORT=8080
DATABASE_URL=postgresql://user:pass@host:5432/dbname
JWT_SECRET=your-production-jwt-secret
CORS_ORIGIN=https://yourdomain.com
```

### Docker Support (Optional)
```dockerfile
# Add Dockerfile for containerization
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📋 TODO / Roadmap

- [ ] Add authentication middleware
- [ ] Implement file upload for images
- [ ] Add email notifications for bookings
- [ ] Create admin dashboard
- [ ] Add payment gateway integration
- [ ] Implement caching (Redis)
- [ ] Add API documentation (Swagger)
- [ ] Create mobile API endpoints
- [ ] Add booking calendar integration
- [ ] Implement advanced reporting

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check your `DATABASE_URL` in `.env`
   - Ensure Neon database is accessible
   - Verify network connectivity

2. **Port Already in Use**
   - Change `PORT` in `.env` file
   - Kill existing processes using the port

3. **Migration Errors**
   - Ensure database exists and is accessible
   - Check SQL syntax in migration files
   - Verify user permissions

### Debug Mode
Set `NODE_ENV=development` in your `.env` file to enable detailed logging and error information.

## 📄 License

This project is licensed under the ISC License - see the LICENSE file for details.

## 📞 Support

For support and questions:
- Create an issue in the GitHub repository
- Contact the development team
- Check the documentation and API examples

---

**Happy Coding!** 🎉