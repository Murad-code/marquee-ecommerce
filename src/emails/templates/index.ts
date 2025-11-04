export { bookingConfirmationTemplate } from './booking-confirmation'
export { adminBookingNotificationTemplate } from './admin-booking-notification'

// Payment confirmation uses booking confirmation template for now
export const paymentConfirmationTemplate = bookingConfirmationTemplate


