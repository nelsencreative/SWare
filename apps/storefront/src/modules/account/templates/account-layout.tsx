"use client"

import React from "react"
import { usePathname } from "next/navigation"

import UnderlineLink from "@modules/common/components/interactive-link"

import AccountNav from "../components/account-nav"
import { HttpTypes } from "@medusajs/types"

interface AccountLayoutProps {
  customer: HttpTypes.StoreCustomer | null
  dashboard?: React.ReactNode
  login?: React.ReactNode
  children?: React.ReactNode
}

const ORDER_DETAILS_PATTERN = /^\/[^/]+\/account\/orders\/details\/[^/]+/

const AccountLayout: React.FC<AccountLayoutProps> = ({
  customer,
  dashboard,
  login,
  children,
}) => {
  const pathname = usePathname()
  const isPublicOrderDetails = ORDER_DETAILS_PATTERN.test(pathname)
  const activeView =
    customer || isPublicOrderDetails
      ? dashboard ?? children
      : login ?? children

  return (
    <div className="small:py-10" data-testid="account-page">
      <div className="content-container h-full flex flex-col">
        <header className="border-b border-sware-border pb-6 mb-8">
          <span className="eyebrow">Account</span>
          <h1 className="mt-2 text-4xl small:text-5xl font-semibold uppercase tracking-[-0.04em] text-sware-fg">
            {customer
              ? "Your account"
              : isPublicOrderDetails
                ? "Order details"
                : "Sign in"}
          </h1>
        </header>
        <div className="grid grid-cols-1 small:grid-cols-[240px_1fr] gap-8">
          <div className="small:border-r border-sware-border small:pr-6">
            {customer && <AccountNav customer={customer} />}
          </div>
          <div className="flex-1 min-w-0">{activeView}</div>
        </div>
        <div className="flex flex-col small:flex-row items-start small:items-end justify-between border-t border-sware-border py-10 gap-8 mt-12">
          <div>
            <h3 className="text-xl-semi tracking-tight mb-2">Need store information?</h3>
            <span className="txt-medium text-sware-muted">
              Shipping information, the return policy, and store terms are
              available from the links on the right.
            </span>
          </div>
          <div className="flex flex-wrap gap-4">
            <UnderlineLink href="/shipping">Shipping</UnderlineLink>
            <UnderlineLink href="/returns">Returns</UnderlineLink>
            <UnderlineLink href="/contact">Contact</UnderlineLink>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AccountLayout
