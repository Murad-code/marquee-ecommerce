import type { Payload } from 'payload'
import {
  bookingConfirmationTemplate,
  adminBookingNotificationTemplate,
  paymentConfirmationTemplate,
} from './templates'
import { getServerSideURL } from '@/utilities/getURL'

interface EmailTemplate {
  subject: string
  html: string
  text: string
}

interface TemplateData extends Record<string, any> {
  bookingNumber?: string
  customerFirstName?: string
  customerLastName?: string
  customerEmail?: string
  customerPhone?: string
  customerCompany?: string
  customerAddress?: string
  marqueeName?: string
  startDate?: string
  endDate?: string
  guestCount?: number
  eventType?: string
  eventLocation?: string
  dailyRate?: number
  numberOfDays?: number
  subtotal?: number
  totalPrice?: number
  discount?: number
  setupTime?: string
  specialRequirements?: string
  status?: string
  paymentStatus?: string
  depositAmount?: number
  paymentLink?: string
  adminPanelLink?: string
}

export class EmailService {
  private payload: Payload

  constructor(payload: Payload) {
    this.payload = payload
  }

  /**
   * Replace template variables in email content
   */
  private replaceTemplateVariables(template: string, data: TemplateData): string {
    let result = template
    for (const [key, value] of Object.entries(data)) {
      const regex = new RegExp(`{{${key}}}`, 'g')
      result = result.replace(regex, value?.toString() || '')
    }
    return result
  }

  /**
   * Send email using Payload's email adapter
   */
  private async sendEmail(
    to: string,
    template: EmailTemplate,
    templateData: TemplateData,
  ): Promise<void> {
    try {
      const subject = this.replaceTemplateVariables(template.subject, templateData)
      const html = this.replaceTemplateVariables(template.html, templateData)
      const text = this.replaceTemplateVariables(template.text, templateData)

      await this.payload.email.sendEmail({
        to,
        subject,
        html,
        text,
      })

      console.log(`Email sent successfully to ${to}`)
    } catch (error) {
      console.error(`Error sending email to ${to}:`, error)
      throw error
    }
  }

  /**
   * Fetch booking data with related customer and marquee
   */
  private async getBookingData(bookingId: string) {
    const booking = await this.payload.findByID({
      collection: 'orders', // Use orders from ecommerce plugin
      id: bookingId,
      depth: 2,
    })

    // Fetch customer
    let customer = null
    if (booking.customer) {
      const customerId =
        typeof booking.customer === 'string' ? booking.customer : booking.customer.id
      try {
        customer = await this.payload.findByID({
          collection: 'customers',
          id: customerId.toString(),
        })
      } catch (error) {
        // Customer might be a User from ecommerce plugin
        try {
          customer = await this.payload.findByID({
            collection: 'users',
            id: customerId.toString(),
          })
        } catch (err) {
          console.error('Error fetching customer:', err)
        }
      }
    }

    // Fetch marquee/product
    let marquee = null
    if (booking.items && booking.items.length > 0 && booking.items[0].product) {
      const productId =
        typeof booking.items[0].product === 'string'
          ? booking.items[0].product
          : booking.items[0].product?.id
      if (productId) {
        try {
          marquee = await this.payload.findByID({
            collection: 'products',
            id: productId.toString(),
          })
        } catch (error) {
          console.error('Error fetching marquee/product:', error)
        }
      }
    }

    return { booking, customer, marquee }
  }

  /**
   * Format date for display
   */
  private formatDate(date: Date | string | undefined): string {
    if (!date) return 'N/A'
    try {
      const dateObj = typeof date === 'string' ? new Date(date) : date
      return new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(dateObj)
    } catch {
      return 'N/A'
    }
  }

  /**
   * Send booking confirmation email to customer
   */
  async sendBookingConfirmation(bookingId: string): Promise<void> {
    try {
      const { booking, customer, marquee } = await this.getBookingData(bookingId)

      if (!customer) {
        throw new Error('Customer not found for booking')
      }

      const customerEmail =
        typeof customer.email === 'string' ? customer.email : customer.email?.toString() || ''
      if (!customerEmail) {
        throw new Error('Customer email not found')
      }

      const customerFirstName =
        typeof customer.firstName === 'string'
          ? customer.firstName
          : customer.name?.split(' ')[0] || 'Valued Customer'

      const marqueeName = marquee?.title || marquee?.name || 'Marquee'
      const bookingNumber = booking.bookingNumber || booking.id?.toString() || 'N/A'

      const templateData: TemplateData = {
        bookingNumber,
        customerFirstName,
        marqueeName,
        startDate: this.formatDate(booking.startDate),
        endDate: this.formatDate(booking.endDate),
        guestCount: booking.eventDetails?.guestCount || 0,
        eventType: booking.eventDetails?.eventType || 'Event',
        eventLocation: booking.eventDetails?.location || 'TBD',
        dailyRate: booking.pricing?.dailyRate || 0,
        numberOfDays: booking.pricing?.numberOfDays || 0,
        subtotal: booking.pricing?.subtotal || 0,
        totalPrice: booking.pricing?.totalPrice || booking.amount || 0,
        setupTime: booking.setupTime ? this.formatDate(booking.setupTime) : 'TBD',
        specialRequirements: booking.specialRequirements || 'None',
        paymentLink: `${getServerSideURL()}/booking-confirmation?bookingId=${bookingId}`,
      }

      await this.sendEmail(customerEmail, bookingConfirmationTemplate, templateData)
    } catch (error) {
      console.error('Error sending booking confirmation email:', error)
      throw error
    }
  }

  /**
   * Send admin notification email for new booking
   */
  async sendAdminBookingNotification(bookingId: string): Promise<void> {
    try {
      const { booking, customer, marquee } = await this.getBookingData(bookingId)

      // Get admin email from environment or use default
      const adminEmail = process.env.ADMIN_EMAIL || process.env.PAYLOAD_ADMIN_EMAIL || 'admin@hertsmarquee.com'

      const customerFirstName =
        typeof customer?.firstName === 'string'
          ? customer.firstName
          : customer?.name?.split(' ')[0] || 'Customer'
      const customerLastName =
        typeof customer?.lastName === 'string'
          ? customer.lastName
          : customer?.name?.split(' ').slice(1).join(' ') || ''
      const customerEmail =
        typeof customer?.email === 'string'
          ? customer.email
          : customer?.email?.toString() || 'N/A'
      const customerPhone =
        typeof customer?.phone === 'string'
          ? customer.phone
          : customer?.phone?.toString() || 'N/A'
      const customerCompany = customer?.company || 'N/A'

      const customerAddress = customer?.address
        ? `${customer.address.street || ''}, ${customer.address.city || ''}, ${customer.address.postcode || ''}`
        : 'N/A'

      const marqueeName = marquee?.title || marquee?.name || 'Marquee'
      const bookingNumber = booking.bookingNumber || booking.id?.toString() || 'N/A'

      const templateData: TemplateData = {
        bookingNumber,
        customerFirstName,
        customerLastName,
        customerEmail,
        customerPhone,
        customerCompany,
        customerAddress,
        marqueeName,
        startDate: this.formatDate(booking.startDate),
        endDate: this.formatDate(booking.endDate),
        guestCount: booking.eventDetails?.guestCount || 0,
        eventType: booking.eventDetails?.eventType || 'Event',
        eventLocation: booking.eventDetails?.location || 'TBD',
        dailyRate: booking.pricing?.dailyRate || 0,
        numberOfDays: booking.pricing?.numberOfDays || 0,
        subtotal: booking.pricing?.subtotal || 0,
        totalPrice: booking.pricing?.totalPrice || booking.amount || 0,
        status: booking.status || 'pending',
        paymentStatus: booking.paymentStatus || 'pending',
        depositAmount: booking.payments?.deposit || 0,
        specialRequirements: booking.specialRequirements || 'None',
        adminPanelLink: `${getServerSideURL()}/admin/collections/orders/${bookingId}`,
      }

      await this.sendEmail(adminEmail, adminBookingNotificationTemplate, templateData)
    } catch (error) {
      console.error('Error sending admin booking notification email:', error)
      throw error
    }
  }

  /**
   * Send payment confirmation email to customer
   */
  async sendPaymentConfirmation(bookingId: string): Promise<void> {
    try {
      const { booking, customer, marquee } = await this.getBookingData(bookingId)

      if (!customer) {
        throw new Error('Customer not found for booking')
      }

      const customerEmail =
        typeof customer.email === 'string' ? customer.email : customer.email?.toString() || ''
      if (!customerEmail) {
        throw new Error('Customer email not found')
      }

      const customerFirstName =
        typeof customer.firstName === 'string'
          ? customer.firstName
          : customer.name?.split(' ')[0] || 'Valued Customer'

      const marqueeName = marquee?.title || marquee?.name || 'Marquee'
      const bookingNumber = booking.bookingNumber || booking.id?.toString() || 'N/A'

      // For now, use the booking confirmation template structure
      // You can create a separate payment-confirmation.ts template if needed
      const templateData: TemplateData = {
        bookingNumber,
        customerFirstName,
        marqueeName,
        startDate: this.formatDate(booking.startDate),
        endDate: this.formatDate(booking.endDate),
        guestCount: booking.eventDetails?.guestCount || 0,
        eventType: booking.eventDetails?.eventType || 'Event',
        eventLocation: booking.eventDetails?.location || 'TBD',
        dailyRate: booking.pricing?.dailyRate || 0,
        numberOfDays: booking.pricing?.numberOfDays || 0,
        subtotal: booking.pricing?.subtotal || 0,
        totalPrice: booking.pricing?.totalPrice || booking.amount || 0,
      }

      // Use payment confirmation template if it exists, otherwise use booking confirmation
      const template = paymentConfirmationTemplate || bookingConfirmationTemplate
      await this.sendEmail(customerEmail, template, templateData)
    } catch (error) {
      console.error('Error sending payment confirmation email:', error)
      throw error
    }
  }
}


