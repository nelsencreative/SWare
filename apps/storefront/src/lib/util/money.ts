import { isEmpty } from "./isEmpty"

type ConvertToLocaleParams = {
  amount: number
  currency_code: string
  minimumFractionDigits?: number
  maximumFractionDigits?: number
  locale?: string
}

export const convertToLocale = ({
  amount,
  currency_code,
  minimumFractionDigits,
  maximumFractionDigits,
  locale = currency_code?.toLowerCase() === "idr" ? "id-ID" : "en-US",
}: ConvertToLocaleParams) => {
  return currency_code && !isEmpty(currency_code)
    ? new Intl.NumberFormat(locale, {
        style: "currency",
        currency: currency_code,
        minimumFractionDigits:
          currency_code.toLowerCase() === "idr" ? 0 : minimumFractionDigits,
        maximumFractionDigits:
          currency_code.toLowerCase() === "idr" ? 0 : maximumFractionDigits,
      }).format(amount)
    : amount.toString()
}
