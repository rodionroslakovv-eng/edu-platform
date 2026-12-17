import 'dotenv/config'
import postgres from 'postgres'

const [orderId, reference, amountText] = process.argv.slice(2)
const amount = Number(amountText)
if (!/^[a-f0-9-]{36}$/i.test(orderId ?? '') || !reference?.trim() || !Number.isInteger(amount) || amount < 1) {
  throw new Error('Usage: pnpm billing:confirm <order-id> <verified-kaspi-receipt-id> <received-kzt>')
}
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required')

const sql = postgres(process.env.DATABASE_URL, { max: 1 })
try {
  const outcome = await sql.begin(async (tx) => {
    const [owner] = await tx`select user_id from subscription_order where id = ${orderId}`
    if (!owner) throw new Error('Order not found')
    await tx`select id from "user" where id = ${owner.user_id} for update`
    const [order] = await tx`select * from subscription_order where id = ${orderId} for update`
    if (!order) throw new Error('Order not found')
    if (order.amount !== amount) throw new Error('Verified amount does not match the order')
    if (order.paid_at) {
      if (order.payment_reference !== reference.trim()) throw new Error('This order has a different receipt')
      return 'Payment already confirmed'
    }

    await tx`
      update subscription_order
      set paid_at = now(), payment_reference = ${reference.trim()}
      where id = ${orderId}
    `
    for (const subject of order.subjects) {
      await tx`
        insert into subject_subscription (user_id, subject, expires_at)
        values (${order.user_id}, ${subject}, now() + interval '30 days')
        on conflict (user_id, subject) do update
        set expires_at = greatest(subject_subscription.expires_at, now()) + interval '30 days'
      `
    }
    return 'Payment confirmed and subject access activated'
  })
  console.log(outcome)
} finally {
  await sql.end()
}
