import { describe, it, expect } from 'vitest'
import { validate, checkoutSchema, loginSchema, registerSchema, reviewSchema, contactSchema, ValidationError } from '../src/lib/validation/schemas'

/**
 * Validation schema tests — ensure Zod schemas reject invalid input and
 * accept valid input for every critical API endpoint.
 */

describe('Checkout schema', () => {
  const validCheckout = {
    customerName: 'Asif Khan',
    customerEmail: 'asif@example.com',
    customerPhone: '03001234567',
    address: '123 University Road',
    city: 'Peshawar',
    zip: '25000',
    items: [{ productId: 'prod_1', qty: 2 }],
    paymentMethod: 'cod',
  }

  it('accepts a valid checkout', () => {
    const result = validate(checkoutSchema, validCheckout)
    expect(result.customerName).toBe('Asif Khan')
    expect(result.items).toHaveLength(1)
  })

  it('accepts an unset optional coupon and payment method', () => {
    const result = validate(checkoutSchema, {
      ...validCheckout,
      paymentMethod: null,
      discountCode: null,
    })
    expect(result.discountCode).toBeNull()
    expect(result.paymentMethod).toBeNull()
  })

  it('rejects missing customer name', () => {
    expect(() => validate(checkoutSchema, { ...validCheckout, customerName: '' })).toThrow(ValidationError)
  })

  it('rejects invalid email', () => {
    expect(() => validate(checkoutSchema, { ...validCheckout, customerEmail: 'not-an-email' })).toThrow(ValidationError)
  })

  it('rejects empty cart', () => {
    expect(() => validate(checkoutSchema, { ...validCheckout, items: [] })).toThrow(ValidationError)
  })

  it('rejects negative quantity', () => {
    expect(() => validate(checkoutSchema, { ...validCheckout, items: [{ productId: 'p1', qty: -1 }] })).toThrow(ValidationError)
  })

  it('rejects non-integer quantity', () => {
    expect(() => validate(checkoutSchema, { ...validCheckout, items: [{ productId: 'p1', qty: 1.5 }] })).toThrow(ValidationError)
  })

  it('rejects too many items', () => {
    const tooMany = Array.from({ length: 101 }, (_, i) => ({ productId: `p${i}`, qty: 1 }))
    expect(() => validate(checkoutSchema, { ...validCheckout, items: tooMany })).toThrow(ValidationError)
  })

  it('rejects extra fields (price tampering attempt)', () => {
    const tampered = { ...validCheckout, items: [{ productId: 'p1', qty: 1, price: 0.01 }] }
    // Zod with default settings strips unknown keys, so price=0.01 is ignored.
    // The server never sees it — proving the schema prevents price tampering.
    const result = validate(checkoutSchema, tampered)
    expect(result.items[0]).not.toHaveProperty('price')
    expect(result.items[0].productId).toBe('p1')
    expect(result.items[0].qty).toBe(1)
  })
})

describe('Login schema', () => {
  it('accepts valid login', () => {
    const result = validate(loginSchema, { email: 'user@test.com', password: 'pass123' })
    expect(result.email).toBe('user@test.com')
  })

  it('rejects invalid email', () => {
    expect(() => validate(loginSchema, { email: 'invalid', password: 'pass' })).toThrow(ValidationError)
  })

  it('rejects empty password', () => {
    expect(() => validate(loginSchema, { email: 'user@test.com', password: '' })).toThrow(ValidationError)
  })
})

describe('Register schema', () => {
  const validRegister = {
    name: 'Asif Khan',
    email: 'asif@test.com',
    password: 'password123',
    shopName: 'Asif Store',
    shopDescription: 'A great shop selling authentic products from KPK.',
  }

  it('accepts valid registration', () => {
    const result = validate(registerSchema, validRegister)
    expect(result.name).toBe('Asif Khan')
  })

  it('rejects short password', () => {
    expect(() => validate(registerSchema, { ...validRegister, password: '123' })).toThrow(ValidationError)
  })

  it('rejects short shop description', () => {
    expect(() => validate(registerSchema, { ...validRegister, shopDescription: 'short' })).toThrow(ValidationError)
  })

  it('rejects invalid shop color', () => {
    expect(() => validate(registerSchema, { ...validRegister, shopColor: 'red' })).toThrow(ValidationError)
  })

  it('accepts valid hex color', () => {
    const result = validate(registerSchema, { ...validRegister, shopColor: '#f59e0b' })
    expect(result.shopColor).toBe('#f59e0b')
  })
})

describe('Review schema', () => {
  it('accepts valid review', () => {
    const result = validate(reviewSchema, {
      productId: 'prod_1',
      customerName: 'Imran K.',
      rating: 5,
      body: 'Great product!',
    })
    expect(result.rating).toBe(5)
  })

  it('rejects rating below 1', () => {
    expect(() => validate(reviewSchema, { productId: 'p1', customerName: 'Test', rating: 0 })).toThrow(ValidationError)
  })

  it('rejects rating above 5', () => {
    expect(() => validate(reviewSchema, { productId: 'p1', customerName: 'Test', rating: 6 })).toThrow(ValidationError)
  })

  it('rejects more than 5 images', () => {
    const images = Array.from({ length: 6 }, (_, i) => `/uploads/img${i}.jpg`)
    expect(() => validate(reviewSchema, { productId: 'p1', customerName: 'Test', rating: 3, images })).toThrow(ValidationError)
  })

  it('accepts 5 images (the max)', () => {
    const images = Array.from({ length: 5 }, (_, i) => `/uploads/img${i}.jpg`)
    const result = validate(reviewSchema, { productId: 'p1', customerName: 'Test', rating: 3, images })
    expect(result.images).toHaveLength(5)
  })
})

describe('Contact schema', () => {
  it('accepts valid contact', () => {
    const result = validate(contactSchema, {
      name: 'Asif',
      email: 'asif@test.com',
      phone: '03001234567',
      message: 'I want to sell on the marketplace.',
    })
    expect(result.name).toBe('Asif')
  })

  it('rejects short message', () => {
    expect(() => validate(contactSchema, {
      name: 'Asif', email: 'asif@test.com', phone: '0300', message: 'hi',
    })).toThrow(ValidationError)
  })

  it('rejects missing phone', () => {
    expect(() => validate(contactSchema, {
      name: 'Asif', email: 'asif@test.com', phone: '', message: 'Hello there',
    })).toThrow(ValidationError)
  })
})

describe('Security: price tampering prevention', () => {
  it('checkout schema strips price from items', () => {
    const tampered = {
      customerName: 'Test',
      customerEmail: 'test@test.com',
      address: '123 Test St',
      city: 'Test',
      zip: '12345',
      items: [{ productId: 'p1', qty: 1, price: 0.01, shopId: 'fake', name: 'forged' }],
    }
    const result = validate(checkoutSchema, tampered)
    // The schema only accepts productId + qty — price/shopId/name are stripped.
    expect(result.items[0]).toEqual({ productId: 'p1', qty: 1 })
    expect(result.items[0]).not.toHaveProperty('price')
    expect(result.items[0]).not.toHaveProperty('shopId')
    expect(result.items[0]).not.toHaveProperty('name')
  })
})
