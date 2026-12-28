// Registration fees in whole rupees per attendee.
export const eventFees = { ceg: 0, other: 150 }
export const workshopFee = 100

export function attendeeFee({ events, workshops }, collegeType) {
  return (events.length ? eventFees[collegeType] : 0) + (workshops.length ? workshopFee : 0)
}
