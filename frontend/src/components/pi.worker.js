// Machin's formula with guard digits. Extend the decimal expansion off the render thread.
self.onmessage = ({ data: digits }) => {
  const unit = 10n ** BigInt(digits + 16)
  function atanReciprocal(q) {
    let sum = 0n
    let power = unit / q
    for (let k = 1n; power !== 0n; k += 2n) {
      sum += power / k
      power /= -q * q
    }
    return sum
  }
  const value = 16n * atanReciprocal(5n) - 4n * atanReciprocal(239n)
  self.postMessage('3.' + value.toString().slice(1, digits + 1))
}
