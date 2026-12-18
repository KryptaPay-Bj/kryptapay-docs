/**
 * What the public API reference exposes, and how it is presented.
 *
 * build-openapi.mjs reads the internal spec (kryptapay-api /docs/json) and keeps
 * ONLY the operations listed in `operations` below. A new internal route never
 * reaches the public docs until someone adds it here.
 */

export const info = {
  title: 'KryptaPay API',
  version: '1.0.0',
  description: [
    'Collect and pay out across Africa — Mobile Money, bank transfers and stablecoins — through one REST API.',
    '',
    'Authenticate every request with your secret API key: `Authorization: Bearer kp_<env>_…`.',
    'All responses use the envelope `{ "ok": boolean, "data"?: …, "error"?: { "code", "message", "details"? } }`.',
  ].join('\n'),
  contact: { name: 'KryptaPay Support', email: 'support@krypta-pay.com', url: 'https://krypta-pay.com' },
}

export const servers = [
  { url: 'https://staging.api.krypta-pay.com', description: 'Sandbox' },
  { url: 'https://api.krypta-pay.com', description: 'Production' },
]

// Display order of the API Reference sidebar.
export const tags = [
  { name: 'Payins', description: 'Collect money from your customers\' Mobile Money wallets.' },
  { name: 'Deposits', description: 'Fund your wallets by bank transfer or stablecoin. KryptaPay reviews each deposit before crediting it.' },
  { name: 'Payouts', description: 'Send money to Mobile Money wallets, bank accounts and stablecoin addresses.' },
  { name: 'Beneficiaries', description: 'People and companies you pay, with their payment accounts and identity verification.' },
  { name: 'Fees', description: 'Know the exact fee before you move money.' },
  { name: 'FX', description: 'Exchange rates, quotes and conversions between your wallets.' },
  { name: 'Wallets', description: 'Balances of your multi-currency wallets.' },
  { name: 'Transactions', description: 'Unified history of every movement on your account.' },
  { name: 'Networks', description: 'Which payment networks are currently available.' },
  { name: 'Status', description: 'Public platform status.' },
]

// Fields removed from every schema: internal routing details integrators must not depend on.
export const stripProperties = ['provider', 'providerRef', 'providerFee', 'providerMode', 'upstreamMode']

// Request-body fields that only make sense from the dashboard (user 2FA, internal links).
// counterpartyId is public: BANK_EUR / BANK_USD payouts require it.
export const stripRequestProperties = ['paymentPin', 'totp', 'invoiceId', 'conversionId']

const BENEFICIARY_DROP = ['approvalSource', 'docsRequiredAt', 'methodDetails', 'isVerified']

const beneficiaryExample = {
  id: 'cmh1a2b3c0001xyz',
  entityType: 'INDIVIDUAL',
  fullName: 'Jean Dupont',
  type: 'FOURNISSEUR',
  country: 'FR',
  email: 'jean.dupont@example.com',
  approvalStatus: 'PENDING',
  rejectionReason: null,
  isBlacklisted: false,
  verificationRequiredAt: '2026-11-11T10:15:00.000Z',
  verification: {
    status: 'NOT_STARTED',
    tosAccepted: false,
    nameMismatch: false,
    lastSentAt: '2026-11-11T10:15:00.000Z',
    rejectionReasons: [],
  },
  accounts: [{
    id: 'cmh1a2b3c0002xyz',
    kind: 'BANK',
    currency: 'EUR',
    label: null,
    bankName: 'BNP Paribas',
    accountHolder: 'Jean Dupont',
    iban: 'FR7630006000011234567890189',
    swiftBic: 'BNPAFRPP',
  }],
}

const beneficiaryCreateExample = {
  entityType: 'INDIVIDUAL',
  fullName: 'Jean Dupont',
  country: 'FR',
  email: 'jean.dupont@example.com',
  accounts: [{
    kind: 'BANK', currency: 'EUR', bankName: 'BNP Paribas', accountHolder: 'Jean Dupont',
    iban: 'FR7630006000011234567890189', swiftBic: 'BNPAFRPP',
  }],
}

const BENEFICIARY_FIELDS = {
  'response:entityType': '`INDIVIDUAL` or `BUSINESS`. Set at creation, cannot be changed.',
  'response:approvalStatus': 'KryptaPay review. Only an `APPROVED` beneficiary can be paid.',
  'response:verificationRequiredAt': 'When set, the beneficiary\'s EUR / USD bank accounts can only be paid once `verification` is `APPROVED` with `tosAccepted: true`.',
  'response:verification': 'Identity verification for EUR / USD bank accounts. `null` until a verification link is sent.',
}
// Beneficiary account input: publish only the current names. The api still
// accepts the former kind `CRYPTO` and field `cryptoAsset`, undocumented.
const BENEFICIARY_ACCOUNT_INPUT = {
  dropRequest: ['cryptoAsset'],
  enumOnly: { 'request:accounts.kind': ['BANK', 'MOMO', 'STABLECOIN'] },
}
const BENEFICIARY_ACCOUNT_FIELDS = {
  'request:accounts.kind': '`BANK`, `MOMO` (mobile money) or `STABLECOIN`.',
  'request:accounts.walletChain': '`STABLECOIN`: network of the address (`ETH`, `POLYGON` or `TRON`).',
  'request:accounts.walletAddress': '`STABLECOIN`: recipient address on that network.',
  'request:accounts.stablecoinAsset': '`STABLECOIN`: `USDC` or `USDT`.',
}
// Same descriptions for a list page, whose beneficiaries sit in `data.items`.
const BENEFICIARY_LIST_FIELDS = Object.fromEntries(
  Object.entries(BENEFICIARY_FIELDS).map(([k, v]) => [k.replace('response:', 'response:items.'), v]),
)

// Enums hoisted into components.schemas when an inline enum matches exactly.
export const sharedEnums = {
  Currency: { from: 'POST /v1/payouts/', at: 'request:currency', description: 'ISO currency code (fiat) or stablecoin ticker.' },
  Network: { from: 'POST /v1/payouts/', at: 'request:network', description: 'Payment network. See [Networks & currencies](/networks) for countries and limits.' },
  MobileMoneyNetwork: { from: 'POST /v1/payins/', at: 'request:network', description: 'Mobile Money network. Payins only accept these; bank and stablecoin deposits are [declared separately](/deposits).' },
  TransactionStatus: { from: 'GET /v1/payins/{reference}', at: 'response:status', description: 'Lifecycle status. `COMPLETED`, `FAILED`, `CANCELLED` and `REFUNDED` are final.' },
}

// Hand-written schemas for routes the internal spec doesn't describe.
export const extraSchemas = {
  SupportedNetwork: {
    type: 'object',
    properties: {
      code: { $ref: '#/components/schemas/Network' },
      currency: { $ref: '#/components/schemas/Currency' },
      country: { type: 'string', description: 'ISO 3166-1 alpha-2 country code.' },
    },
    required: ['code', 'currency', 'country'],
  },
}

const MSISDN_DESC = 'MSISDN, local or international format (digits only or with a leading "+"), e.g. "97000000", "22997000000", or "+22997000000".'

// Integrator reference and metadata, shared by payins and payouts.
const EXTERNAL_REF_FIELDS = (kind, guide) => ({
  'request:externalRef': `Your own identifier for this ${kind} (e.g. an order number), 1 to 100 characters. While a ${kind} with this \`externalRef\` is not \`FAILED\` or \`CANCELLED\`, another one is refused with \`409 external_ref_taken\`. Unique per environment. See [Your own reference and metadata](${guide}).`,
  'request:metadata': 'Free key/value pairs stored as sent and returned in responses and webhooks. Up to 20 keys (40 characters at most); values are strings (500 characters at most), numbers or booleans.',
  'response:externalRef': 'The `externalRef` you sent, or `null`.',
  'response:metadata': 'The `metadata` you sent, or `null`.',
})

const payoutExample = {
  id: 'cmgx2k1qv0001s60f8h3n5z7a',
  reference: 'tx_V1StGXR8Z5jdHi6BmyT',
  status: 'PROCESSING',
  amount: '15000',
  currency: 'XOF',
  fee: '150',
  network: 'MTN_BJ',
  description: 'Supplier payment #1042',
  externalRef: 'PO-1042',
  metadata: { supplierId: 'SUP-88', batch: 3 },
  recipient: { msisdn: '22997000000' },
  failureReason: null,
  initiatedAt: '2026-10-27T10:15:00.000Z',
  settledAt: null,
  failedAt: null,
  idempotencyKey: '4b17ddc6-4d7f-4d3e-a7d5-62e3c7f2d18d',
  approvedAt: '2026-10-27T10:15:00.000Z',
  autoExecuted: true,
  frozen: false,
}

const walletExample = {
  id: 'cmgx2k1qv0002s60f1a9b8c7d',
  kind: 'FIAT',
  currency: 'XOF',
  label: 'XOF wallet',
  balance: '1250000',
  reserved: '15150',
  available: '1234850',
  chain: null,
  address: null,
  byCountry: [{ country: 'BJ', amount: '1250000' }],
}

const transactionExample = {
  id: 'cmgx2k1qv0001s60f8h3n5z7a',
  reference: 'tx_V1StGXR8Z5jdHi6BmyT',
  type: 'PAYOUT',
  direction: 'OUTGOING',
  status: 'COMPLETED',
  amount: '15000',
  currency: 'XOF',
  fee: '150',
  grossAmount: '15150',
  network: 'MTN_BJ',
  description: 'Supplier payment #1042',
  category: 'suppliers',
  initiatedAt: '2026-10-27T10:15:00.000Z',
  settledAt: '2026-10-27T10:15:42.000Z',
  failedAt: null,
  failureReason: null,
}

const depositExample = {
  id: 'cmdep4k2x0000s60fq7w8e9r1',
  reference: 'dep_7Hk2LmP9qRsT4uVwXy',
  ticketRef: 'DEP-2026-11-7K3F9A',
  channel: 'BANK',
  currency: 'XOF',
  declaredAmount: '2500000',
  status: 'PENDING',
  bankName: 'Ecobank Bénin',
  payerName: 'Awa Koné SARL',
  network: null,
  txHash: null,
  hasProof: true,
  confirmedAmount: null,
  decisionNote: null,
  reviewedAt: null,
  expiresAt: null,
  payerCountry: null,
  feeBps: null,
  feeAmount: null,
  creditedAmount: null,
  createdAt: '2026-11-19T09:30:00.000Z',
}

// GIMAC deposit, just declared: the payer has 30 minutes (indicative) to pay.
const gimacDepositExample = {
  ...depositExample,
  id: 'cmdepg7h3k0000s60fz9y8x7w6',
  reference: 'dep_Gm4Qx8Lw2Rt6Yp0Zs3',
  ticketRef: 'DEP-2026-11-G4Q8LW',
  channel: 'GIMAC',
  currency: 'XAF',
  declaredAmount: '50000',
  bankName: null,
  payerName: 'Paul Mbarga',
  hasProof: false,
  expiresAt: '2026-11-19T10:00:00.000Z',
  payerCountry: 'CM',
  feeBps: 200,
}

// Deposit fields that only some channels fill.
const DEPOSIT_RESPONSE_FIELDS = {
  'response:ticketRef': 'Reference to quote to support. For `GIMAC`, the payer puts it in the payment description.',
  'response:expiresAt': '`GIMAC`: indicative payment deadline (30 minutes). A late payment can still be approved. `null` otherwise.',
  'response:payerCountry': '`GIMAC`: CEMAC country of the paying account. `null` otherwise.',
  'response:feeBps': '`GIMAC`: entry fee rate in basis points (200 = 2 %), fixed at declaration. `null` otherwise.',
  'response:feeAmount': '`GIMAC`, once `APPROVED`: fee deducted from `confirmedAmount`. `null` otherwise.',
  'response:creditedAmount': '`GIMAC`, once `APPROVED`: net amount credited to your wallet. `null` otherwise.',
}
const DEPOSIT_LIST_FIELDS = Object.fromEntries(
  Object.entries(DEPOSIT_RESPONSE_FIELDS).map(([k, v]) => [k.replace('response:', 'response:items.'), v]),
)
// Deposit review outcome, for the operation descriptions.
const DEPOSIT_REVIEW = 'Every deposit is **reviewed by KryptaPay** before your wallet is credited: it starts `PENDING`, then becomes `APPROVED` (wallet credited) or `REJECTED`. You receive the `DEPOSIT_APPROVED` / `DEPOSIT_REJECTED` [webhook](/webhooks), or poll [Get a deposit](/api-reference/deposits/get).'

/**
 * Public operations, keyed "METHOD /internal/path" exactly as in the internal spec.
 *  - auth:       'apiKey' (default) or 'none'
 *  - scope:      API key scope a write needs (reads accept any valid key)
 *  - idempotent: documents the Idempotency-Key header (only routes that honour it)
 *  - errors:   extra error statuses beyond the defaults (401/403/429 for apiKey ops)
 *  - fields:   { 'request:a.b' | 'response:a.b' | 'param:name': description }
 *  - required: { 'request' | 'request:a.b': [...] } fields to mark required (added to the internal list)
 *  - dropParams / dropResponse: query params / response fields to hide
 *  - deprecated: true marks the operation deprecated in the published spec
 *  - dropRequest: request-body fields to hide (dashboard-only for this operation)
 *  - enumOnly:   { 'request:a.b' | 'param:name': [...] } narrow an enum to the values integrators send
 *  - binaryResponse: { contentTypes: [...], description } for a route that returns a file
 */
export const operations = {
  // ── Payins ────────────────────────────────────────────────────────────
  'POST /v1/payins/': {
    tag: 'Payins',
    operationId: 'createPayin',
    summary: 'Create a payin',
    description: [
      'Charges a customer\'s Mobile Money wallet directly. Depending on the operator, the response tells you what the customer must do next:',
      '',
      '- **Phone prompt** (most operators) — `checkoutUrl` is `null`; the customer approves on their phone with their PIN.',
      '- **Operator redirect** (e.g. Wave, Djamo, Orange Money Senegal) — redirect the customer to `checkoutUrl`; they come back to your `redirectUrl`.',
      '- **Code** (Orange Money Côte d\'Ivoire and Burkina Faso) — `otpRequired` is true: show `otpInstructions` and send the code to [Confirm a payin with a code](/api-reference/payins/confirm-otp).',
      '',
      'The payin starts as `PENDING`; listen for the `PAYIN_RECEIVED` / `PAYIN_FAILED` webhooks or poll [Get a payin](/api-reference/payins/get).',
      '',
      'When the operator can\'t start the payin, the response still carries its reference in `error.details.reference` ([what to do](/payins#if-the-payin-cant-be-started)):',
      '',
      '- `502 payin_unavailable` — refused, the customer was not charged. The payin is `FAILED`.',
      '- `504 provider_timeout` — no definite answer, the customer may have received the request. The payin stays `PENDING` until its final status. Don\'t retry automatically.',
      '',
      'In sandbox the payin is simulated: the customer number chooses the outcome. See [Test in sandbox](/testing).',
    ].join('\n'),
    scope: 'payins:write',
    errors: [409, 422, 502, 504],
    required: { 'request': ['network'], 'request:customer': ['msisdn'] },
    fields: {
      'request:customer.msisdn': `${MSISDN_DESC} The wallet that will be charged.`,
      'request:network': 'Mobile Money network to charge. Must match `currency`. Bank and stablecoin networks are refused (`422`): declare those deposits with [Declare a deposit](/api-reference/deposits/create).',
      'request:redirectUrl': 'Where the operator sends the customer back after an operator redirect (`checkoutUrl`).',
      'request:expiresInSec': 'How long the customer has to approve the payment, in seconds (60 to 86400).',
      'response:checkoutUrl': 'Operator page to redirect the customer to, for operators that need it. `null` when the customer approves on their phone.',
      'response:otpRequired': 'True when the operator needs a one-time code from the customer to confirm the payment.',
      'response:otpInstructions': 'Text to show the customer explaining how to obtain the code.',
      ...EXTERNAL_REF_FIELDS('payin', '/payins#your-own-reference-and-metadata'),
    },
    dropResponse: ['checkoutToken'],
    requestExample: {
      amount: '5000',
      currency: 'XOF',
      network: 'MTN_BJ',
      customer: { fullName: 'Awa Koné', msisdn: '22997000000', email: 'awa@example.com' },
      redirectUrl: 'https://example.com/orders/1042',
      expiresInSec: 900,
      externalRef: 'ORDER-1042',
      metadata: { customerId: 'C-501', channel: 'mobile-app' },
    },
    responseExample: {
      ok: true,
      data: {
        reference: 'tx_3Jk9QwErTy7uIoPa2Sd',
        status: 'PENDING',
        amount: '5000',
        currency: 'XOF',
        checkoutUrl: null,
        expiresInSec: 900,
        otpRequired: false,
        otpInstructions: null,
        externalRef: 'ORDER-1042',
        metadata: { customerId: 'C-501', channel: 'mobile-app' },
      },
    },
  },
  'POST /v1/payins/{reference}/confirm-otp': {
    tag: 'Payins',
    operationId: 'confirmPayinOtp',
    summary: 'Confirm a payin with a code',
    description: [
      'Completes a payin whose creation returned `otpRequired: true` (e.g. Orange Money Côte d\'Ivoire and Burkina Faso).',
      'Show the customer `otpInstructions`, collect the code they generate on their phone, then send it here.',
      '',
      'On success the payin moves to `PROCESSING`; the final result arrives by webhook. Errors: `bad_status` (payin no longer `PENDING`), `otp_unsupported` (this payin doesn\'t use a code), `otp_failed` (wrong code or refused by the operator — let the customer generate a new code and retry).',
      '',
      '`504 provider_timeout`: the operator gave no definite answer, so the payment may have been approved. The payin moves to `PROCESSING` and its final result arrives by webhook. Don\'t send the code again.',
    ].join('\n'),
    scope: 'payins:write',
    errors: [404, 422, 504],
    fields: {
      'param:reference': 'Payin reference (`tx_…`) or id.',
      'request:otp': 'Code generated by the customer, as they typed it.',
    },
    requestExample: { otp: '482913' },
    responseExample: { ok: true, data: { reference: 'tx_3Jk9QwErTy7uIoPa2Sd', status: 'PROCESSING' } },
  },
  'GET /v1/payins/{reference}': {
    tag: 'Payins',
    operationId: 'getPayin',
    summary: 'Get a payin',
    description: 'Returns the current status of a payin, by `reference` (`tx_…`) or id. Use it to confirm a webhook before fulfilling an order.',
    errors: [404],
    responseExample: {
      ok: true,
      data: {
        reference: 'tx_3Jk9QwErTy7uIoPa2Sd',
        status: 'COMPLETED',
        amount: '5000',
        currency: 'XOF',
        network: 'MTN_BJ',
        checkoutUrl: null,
        expiresAt: '2026-10-27T10:30:00.000Z',
        initiatedAt: '2026-10-27T10:15:00.000Z',
        settledAt: '2026-10-27T10:16:05.000Z',
        externalRef: 'ORDER-1042',
        metadata: { customerId: 'C-501', channel: 'mobile-app' },
      },
    },
  },

  // ── Deposits (bank transfer, stablecoin, GIMAC) ──────────────────────
  'GET /v1/collect-accounts/': {
    tag: 'Deposits',
    operationId: 'listDepositBankAccounts',
    summary: 'List KryptaPay bank accounts',
    description: 'KryptaPay bank accounts you can wire money to, with the details to put on the transfer. Then [declare the deposit](/api-reference/deposits/create) with channel `BANK`. An empty list means no account is open in that country yet: contact support.',
    fields: {
      'param:country': 'ISO 3166-1 alpha-2 country code of the account (e.g. `BJ`, `CI`, `NG`). Omit to list every country.',
      'response:items.notes': 'Instructions to follow for the transfer (e.g. reference to put in the wire).',
    },
    responseExample: {
      ok: true,
      data: {
        items: [{
          // Placeholder values: never copy them, always read the live response.
          id: 'cmcol8x2k0000s60f1a2b3c4d', country: 'BJ', currency: 'XOF',
          bankName: 'Example Bank', beneficiaryName: 'KryptaPay',
          iban: 'BJ00EXAMPLE0000000000000000', bic: 'EXAMPLEXXX',
          accountNumber: null, routingNumber: null, swift: 'EXAMPLEXXX',
          notes: 'Put your KryptaPay ticket reference in the transfer label.',
        }],
      },
    },
  },
  'GET /v1/deposits/stablecoin-address': {
    tag: 'Deposits',
    operationId: 'getStablecoinDepositAddress',
    summary: 'Get the stablecoin deposit address',
    description: 'KryptaPay address to send a stablecoin deposit to, for one asset on one network. Send **only** that asset on that network, then [declare the deposit](/api-reference/deposits/create) with channel `STABLECOIN` and the transaction hash. `404 no_address` when no address is open for that pair.',
    errors: [404],
    fields: {
      'param:asset': 'Stablecoin to send.',
      'param:network': 'Network to send it on.',
    },
    responseExample: {
      ok: true,
      // Placeholder address: never send funds to it, always read the live response.
      data: { asset: 'USDT', network: 'TRON', address: 'TEXAMPLEADDRESSxxxxxxxxxxxxxxxxxx', label: 'KryptaPay USDT TRON' },
    },
  },
  'GET /v1/deposits/gimac': {
    tag: 'Deposits',
    operationId: 'getGimacDepositDetails',
    summary: 'Get the GIMAC payment details',
    description: [
      'What a payer needs to pay KryptaPay by GIMAC from a bank or mobile money account in the CEMAC zone: the merchant name and code, whether a QR code is available, and the entry fee for each country.',
      '',
      'Check `available` before offering GIMAC: when it is `false`, [declaring a GIMAC deposit](/api-reference/deposits/create) returns `409 gimac_unavailable`.',
    ].join('\n'),
    dropResponse: ['outBps'],
    fields: {
      'response:available': 'Whether GIMAC deposits can be declared right now.',
      'response:currency': 'Always `XAF`.',
      'response:merchantName': 'Merchant name the payer sees in their app.',
      'response:merchantCode': 'Merchant code to enter when the payer cannot scan the QR code.',
      'response:hasQr': 'Whether [Get the GIMAC QR code](/api-reference/deposits/gimac-qr) returns an image.',
      'response:qrUpdatedAt': 'When the QR code last changed. Add it to the image URL (`?v=…`) to refresh a cached copy.',
      'response:expiryMinutes': 'Indicative time the payer has to pay after the deposit is declared.',
      'response:countries': 'CEMAC countries a payer can pay from (ISO 3166-1 alpha-2).',
      'response:fees': 'Entry fee per country, in basis points (`inBps`, 200 = 2 %), deducted from the amount received.',
    },
    responseExample: {
      ok: true,
      data: {
        available: true, currency: 'XAF', merchantName: 'KRYPTAPAY', merchantCode: 'EXAMPLE123',
        hasQr: true, qrUpdatedAt: '2026-11-13T08:00:00.000Z', expiryMinutes: 30,
        countries: ['CM', 'CG', 'GA', 'TD', 'CF', 'GQ'],
        fees: {
          CM: { inBps: 200 }, CG: { inBps: 400 }, GA: { inBps: 220 },
          TD: { inBps: 250 }, CF: { inBps: 220 }, GQ: { inBps: 250 },
        },
      },
    },
  },
  'GET /v1/deposits/gimac/qr': {
    tag: 'Deposits',
    operationId: 'getGimacQrCode',
    summary: 'Get the GIMAC QR code',
    description: 'The KryptaPay GIMAC QR code, as an image to show to the payer next to the amount and the `ticketRef` of the deposit you declared. `404 not_found` when GIMAC is off or no QR code is set: show `merchantCode` instead.',
    errors: [404],
    binaryResponse: { contentTypes: ['image/png', 'image/jpeg', 'image/webp'], description: 'The QR code image.' },
  },
  'POST /v1/deposits/': {
    tag: 'Deposits',
    operationId: 'createDeposit',
    summary: 'Declare a deposit',
    description: [
      'Declares money you sent to KryptaPay **outside** the API, so it can be credited to your wallet in `currency`:',
      '',
      '- **Bank transfer** (`BANK`): wire to an account from [List KryptaPay bank accounts](/api-reference/deposits/bank-accounts), then declare it with the transfer receipt in `proof`.',
      '- **Stablecoin** (`STABLECOIN`): send USDC or USDT to the address from [Get the stablecoin deposit address](/api-reference/deposits/stablecoin-address), then declare it with `network` and `txHash`.',
      '- **GIMAC** (`GIMAC`, XAF only): declare it **before** the payment, with `payerCountry`. Then show the payer the [QR code](/api-reference/deposits/gimac-qr) or the merchant code, the amount and the `ticketRef` to put in the payment description.',
      '',
      DEPOSIT_REVIEW,
      'For `GIMAC`, the entry fee of the payer\'s country is deducted: `creditedAmount` is what reaches your wallet.',
      '',
      'Mobile Money collections are not declared here: use [Create a payin](/api-reference/payins/create).',
    ].join('\n'),
    scope: 'payins:write',
    errors: [409, 422],
    dropRequest: ['payerPhone'],
    enumOnly: { 'request:channel': ['BANK', 'STABLECOIN', 'GIMAC'], 'request:network': ['ETH', 'POLYGON', 'TRON'] },
    fields: {
      ...DEPOSIT_RESPONSE_FIELDS,
      'request:channel': '`BANK` for a bank transfer, `STABLECOIN` for a USDC / USDT transfer, `GIMAC` for a GIMAC payment in the CEMAC zone.',
      'request:currency': 'Wallet to credit. For `STABLECOIN`, the asset you sent (`USDC` or `USDT`). For `GIMAC`, `XAF`.',
      'request:declaredAmount': 'Amount sent (or, for `GIMAC`, to be paid), as a decimal string. KryptaPay credits the amount actually received (`confirmedAmount`).',
      'request:bankName': '`BANK`: bank the transfer was sent from.',
      'request:payerName': '`BANK`: name of the account holder who sent the transfer. `GIMAC`: name of the payer (optional, helps KryptaPay match the payment).',
      'request:payerCountry': '`GIMAC` (required): CEMAC country of the paying account. It sets the entry fee, see [Get the GIMAC payment details](/api-reference/deposits/gimac).',
      'request:network': '`STABLECOIN`: network the transfer was sent on.',
      'request:txHash': '`STABLECOIN`: transaction hash. Replaces `proof` for stablecoin deposits.',
      'request:proof': 'Proof of the transfer (bank receipt, statement extract…), base64-encoded. Required for `BANK`, not needed for `GIMAC`. PDF, JPEG, PNG or WebP; the whole request must stay under 15 MB.',
    },
    dropResponse: ['payerPhone'],
    requestExample: {
      channel: 'BANK',
      currency: 'XOF',
      declaredAmount: '2500000',
      bankName: 'Ecobank Bénin',
      payerName: 'Awa Koné SARL',
      proof: { filename: 'wire-receipt.pdf', mimeType: 'application/pdf', base64: 'JVBERi0xLjcKJc...' },
    },
    responseExample: { ok: true, data: depositExample },
  },
  'GET /v1/deposits/': {
    tag: 'Deposits',
    operationId: 'listDeposits',
    summary: 'List deposits',
    description: 'Your declared deposits, most recent first. Pass `nextCursor` as `cursor` to get the next page.',
    fields: DEPOSIT_LIST_FIELDS,
    dropResponse: ['payerPhone'],
    responseExample: {
      ok: true,
      data: {
        items: [
          {
            ...depositExample, id: 'cmdep9t1z0000s60fa1b2c3d4', reference: 'dep_Qw3Er5Ty7Ui9Op1As2', ticketRef: 'DEP-2026-11-9QW3ER',
            channel: 'STABLECOIN', currency: 'USDT', declaredAmount: '1500', bankName: null, payerName: null,
            network: 'TRON', txHash: '9f2c1e7a4b3d8f6e5a2c1b0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f', hasProof: false,
            status: 'APPROVED', confirmedAmount: '1500', reviewedAt: '2026-11-19T11:02:00.000Z', createdAt: '2026-11-19T10:41:00.000Z',
          },
          {
            ...gimacDepositExample, status: 'APPROVED', confirmedAmount: '50000',
            feeAmount: '1000', creditedAmount: '49000', reviewedAt: '2026-11-19T09:58:00.000Z', createdAt: '2026-11-19T09:31:00.000Z',
          },
          depositExample,
        ],
        nextCursor: null,
      },
    },
  },
  'GET /v1/deposits/{id}': {
    tag: 'Deposits',
    operationId: 'getDeposit',
    summary: 'Get a deposit',
    description: 'One deposit, by `id`, `reference` (`dep_…`) or `ticketRef` (`DEP-…`). Use it to confirm a `DEPOSIT_APPROVED` / `DEPOSIT_REJECTED` webhook, or poll it until KryptaPay has reviewed the deposit.',
    errors: [404],
    fields: { ...DEPOSIT_RESPONSE_FIELDS, 'param:id': 'Deposit id, `reference` or `ticketRef`.' },
    dropResponse: ['payerPhone'],
    responseExample: {
      ok: true,
      data: { ...depositExample, status: 'APPROVED', confirmedAmount: '2500000', reviewedAt: '2026-11-19T14:12:00.000Z' },
    },
  },
  'POST /v1/deposits/{id}/proof': {
    tag: 'Deposits',
    operationId: 'attachDepositProof',
    summary: 'Attach a proof to a deposit',
    description: 'Adds or replaces the proof of a deposit that is still `PENDING`. `409 bad_status` once KryptaPay has reviewed it.',
    scope: 'payins:write',
    errors: [404, 409, 422],
    fields: { ...DEPOSIT_RESPONSE_FIELDS, 'param:id': 'Deposit id, `reference` or `ticketRef`.' },
    dropResponse: ['payerPhone'],
    requestExample: { proof: { filename: 'statement-extract.png', mimeType: 'image/png', base64: 'iVBORw0KGgo...' } },
    responseExample: { ok: true, data: depositExample },
  },

  // ── Payouts ───────────────────────────────────────────────────────────
  'POST /v1/payouts/': {
    tag: 'Payouts',
    operationId: 'createPayout',
    summary: 'Create a payout',
    description: [
      'Sends money from your wallet in `currency` to a recipient. The amount plus fee is reserved immediately.',
      '',
      '- **Mobile Money** payouts are usually executed straight away.',
      '- **Bank** (`BANK_*`) and **stablecoin** (`ETH`, `POLYGON`, `TRON`) payouts are always reviewed by KryptaPay before being sent: they stay `PENDING` until then.',
      '',
      'Always send an `Idempotency-Key`: retrying with the same key returns the original payout instead of paying twice.',
      'Listen for the `PAYOUT_COMPLETED` / `PAYOUT_FAILED` webhooks for the final result.',
    ].join('\n'),
    scope: 'payouts:write',
    idempotent: true,
    errors: [409, 422],
    fields: {
      'request:recipient': 'Which fields are required depends on `network`: mobile money networks require msisdn; BANK_NGN requires accountNumber and bankCode; stablecoin networks (ETH/POLYGON/TRON) require address; BANK_EUR and BANK_USD require the iban (or accountNumber) saved on the beneficiary given in `counterpartyId`. The other bank rails (BANK_XOF, BANK_XAF, BANK_GHS, BANK_CDF) are settled manually by KryptaPay today, so at least one recipient identifier is required but no specific field is enforced yet.',
      'request:counterpartyId': 'Id of a saved [beneficiary](/beneficiaries) to pay. Required for BANK_EUR and BANK_USD. The beneficiary must be approved, not blacklisted and, for EUR / USD bank payouts, verified.',
      'request:recipient.msisdn': `${MSISDN_DESC} Required for mobile money networks.`,
      'request:recipient.bankName': 'Informational only today — no payment provider reads this field. Kept for display / forward-compatibility.',
      'request:recipient.bankId': 'Informational only today — no payment provider reads this field. Use bankCode instead.',
      'request:recipient.bankCode': "Bank code identifying the recipient's bank. Required for BANK_NGN (along with accountNumber) — this is the field payment providers actually read for Nigerian bank transfers.",
      'request:recipient.accountNumber': 'Recipient bank account number (e.g. Nigerian NUBAN). Required for BANK_NGN, along with bankCode.',
      'request:recipient.customerId': 'Your own identifier for this recipient.',
      'request:category': 'Free-form label for your reporting (e.g. `salaries`, `suppliers`).',
      'response:frozen': 'True when the payout is on hold for compliance review. It stays PENDING until cleared; do not resubmit it.',
      'response:autoExecuted': 'True when the payout was sent without manual approval.',
      ...EXTERNAL_REF_FIELDS('payout', '/payouts#your-own-reference-and-metadata'),
    },
    requestExample: {
      amount: '15000',
      currency: 'XOF',
      network: 'MTN_BJ',
      recipient: { msisdn: '22997000000', fullName: 'Koffi Mensah' },
      description: 'Supplier payment #1042',
      category: 'suppliers',
      externalRef: 'PO-1042',
      metadata: { supplierId: 'SUP-88', batch: 3 },
    },
    responseExample: { ok: true, data: payoutExample },
  },
  'GET /v1/payouts/': {
    tag: 'Payouts',
    operationId: 'listPayouts',
    summary: 'List payouts',
    description: 'Most recent first. Pass `nextCursor` from the previous page as `cursor` to get the next one; `nextCursor` is `null` on the last page.',
    fields: { 'param:externalRef': 'Only payouts created with this `externalRef`. Can return several payouts: the earlier ones failed or were cancelled.' },
    responseExample: { ok: true, data: { items: [payoutExample], nextCursor: null } },
  },
  'GET /v1/payouts/{id}': {
    tag: 'Payouts',
    operationId: 'getPayout',
    summary: 'Get a payout',
    description: 'Retrieve a payout by id or by `reference` (`tx_…`).',
    errors: [404],
    fields: { 'param:id': 'Payout id or reference.' },
    responseExample: { ok: true, data: { ...payoutExample, status: 'COMPLETED', settledAt: '2026-10-27T10:15:42.000Z' } },
  },
  'POST /v1/payouts/{id}/cancel': {
    tag: 'Payouts',
    operationId: 'cancelPayout',
    summary: 'Cancel a payout',
    description: 'Cancels a payout that is still `PENDING` and releases the reserved funds. Returns `409` once the payout is processing or final.',
    scope: 'payouts:write',
    errors: [404, 409],
    fields: { 'param:id': 'Payout id or reference.' },
    responseExample: { ok: true, data: { ...payoutExample, status: 'CANCELLED' } },
  },

  // ── Beneficiaries ─────────────────────────────────────────────────────
  'POST /v1/counterparties/': {
    tag: 'Beneficiaries',
    operationId: 'createBeneficiary',
    summary: 'Create a beneficiary',
    description: [
      'Saves a person (`INDIVIDUAL`) or company (`BUSINESS`) you pay, with its payment accounts. It starts as `PENDING` until KryptaPay approves it.',
      '',
      'An `INDIVIDUAL` can only hold `EUR` / `USD` bank accounts. A `BUSINESS` must send its trade register extract (`rccm`) and its manager\'s ID (`id_director`) in `documents`.',
      'When the beneficiary has an `EUR` or `USD` bank account, `email` is required and we email them an identity verification link. See [Beneficiaries](/beneficiaries).',
      '',
      'The request body can be up to 50 MB.',
    ].join('\n'),
    scope: 'payouts:write',
    errors: [422],
    ...BENEFICIARY_ACCOUNT_INPUT,
    fields: {
      ...BENEFICIARY_FIELDS,
      ...BENEFICIARY_ACCOUNT_FIELDS,
      'request:entityType': '`INDIVIDUAL` or `BUSINESS` (default). Cannot be changed later.',
      'request:email': 'Required when the beneficiary has an `EUR` or `USD` bank account: the verification link is sent there. An email already used to verify the other entity type is refused (`422 email_used_by_other_entity_type`).',
      'request:accounts': 'At most one account per `kind` and `currency`.',
      'request:documents': 'Company documents, each `{ kind, filename, mimeType, base64 }`. Not accepted for an `INDIVIDUAL`.',
    },
    dropResponse: BENEFICIARY_DROP,
    requestExample: beneficiaryCreateExample,
    responseExample: { ok: true, data: beneficiaryExample },
  },
  'GET /v1/counterparties/': {
    tag: 'Beneficiaries',
    operationId: 'listBeneficiaries',
    summary: 'List beneficiaries',
    description: 'Most recent first. Pass `nextCursor` from the previous page as `cursor` to get the next one; `nextCursor` is `null` on the last page.',
    fields: BENEFICIARY_LIST_FIELDS,
    dropResponse: BENEFICIARY_DROP,
    responseExample: { ok: true, data: { items: [beneficiaryExample], nextCursor: null } },
  },
  'GET /v1/counterparties/{id}': {
    tag: 'Beneficiaries',
    operationId: 'getBeneficiary',
    summary: 'Get a beneficiary',
    description: 'Returns a beneficiary with its accounts, approval and verification status.',
    errors: [404],
    fields: { ...BENEFICIARY_FIELDS, 'param:id': 'Beneficiary id.' },
    dropResponse: BENEFICIARY_DROP,
    responseExample: { ok: true, data: { ...beneficiaryExample, verification: { ...beneficiaryExample.verification, status: 'UNDER_REVIEW' } } },
  },
  'PATCH /v1/counterparties/{id}': {
    tag: 'Beneficiaries',
    operationId: 'updateBeneficiary',
    summary: 'Update a beneficiary',
    description: [
      'Any change sends the beneficiary back to `PENDING` until KryptaPay reviews it again. `entityType` cannot be changed.',
      '',
      '`accounts` and `documents`, when sent, replace the whole list. Changing `email` starts a new verification at the new address.',
    ].join('\n'),
    scope: 'payouts:write',
    errors: [404, 422],
    ...BENEFICIARY_ACCOUNT_INPUT,
    fields: { ...BENEFICIARY_FIELDS, ...BENEFICIARY_ACCOUNT_FIELDS, 'param:id': 'Beneficiary id.' },
    dropResponse: BENEFICIARY_DROP,
    requestExample: { email: 'j.dupont@example.com' },
    responseExample: { ok: true, data: { ...beneficiaryExample, email: 'j.dupont@example.com' } },
  },
  'POST /v1/counterparties/{id}/verification': {
    tag: 'Beneficiaries',
    operationId: 'sendBeneficiaryVerification',
    summary: 'Send the verification link',
    description: [
      'Emails the beneficiary a new identity verification link, required before their `EUR` / `USD` bank accounts can be paid.',
      'Use it when they lost the email, or to start verification for a beneficiary saved before it existed.',
      '',
      'Errors: `no_verified_account`, `email_required`, `country_not_supported`, `email_used_by_other_entity_type`, `verification_request_rejected` (422); `already_verified`, `resend_too_soon` (less than 10 minutes since the last link), `verification_unavailable` (409); `verification_provider_error` (502).',
    ].join('\n'),
    scope: 'payouts:write',
    errors: [404, 409, 422, 502],
    fields: { ...BENEFICIARY_FIELDS, 'param:id': 'Beneficiary id.' },
    dropResponse: BENEFICIARY_DROP,
    responseExample: { ok: true, data: beneficiaryExample },
  },

  // ── Fees ──────────────────────────────────────────────────────────────
  'GET /v1/fees/quote': {
    tag: 'Fees',
    operationId: 'quoteFee',
    summary: 'Quote a fee',
    description: 'Returns the fee for a payin or payout before you create it, and for payouts the maximum you can send with your current balance.',
    errors: [422],
    fields: {
      'response:networkFee': 'Fee charged for this operation.',
      'response:totalDebit': 'Payout: amount + fee debited from your wallet.',
      'response:netCredited': 'Payin: amount credited to your wallet after fee.',
      'response:available': 'Your current available balance in this currency.',
      'response:maxSendable': 'Payout: largest amount you can send right now, fee included.',
    },
    responseExample: {
      ok: true,
      data: {
        direction: 'PAYOUT',
        amount: '15000',
        currency: 'XOF',
        network: 'MTN_BJ',
        networkFee: '150',
        totalDebit: '15150',
        netCredited: null,
        available: '1234850',
        maxSendable: '1222623',
      },
    },
  },

  // ── FX ────────────────────────────────────────────────────────────────
  'GET /v1/fx/rates': {
    tag: 'FX',
    operationId: 'listFxRates',
    summary: 'List exchange rates',
    description: 'Current mid, buy and sell rates for every supported pair. Public — no API key needed.',
    auth: 'none',
  },
  'POST /v1/fx/quote': {
    tag: 'FX',
    operationId: 'quoteFx',
    summary: 'Quote a conversion',
    description: 'Indicative quote, valid until `expiresAt` (60 seconds). With `side: "debit_from"` the `amount` is what leaves your `from` wallet; with `credit_to` it is what lands in your `to` wallet.',
    errors: [404, 422],
    requestExample: { from: 'EUR', to: 'XOF', amount: '1000', side: 'debit_from' },
    responseExample: {
      ok: true,
      data: {
        from: 'EUR', to: 'XOF', fromAmount: '1000', toAmount: '650000',
        midRate: '655.957', appliedRate: '650', spreadBps: 90,
        expiresAt: '2026-10-27T10:16:00.000Z',
      },
    },
  },
  'POST /v1/fx/convert': {
    tag: 'FX',
    operationId: 'convertFx',
    summary: 'Convert between wallets',
    description: [
      'Executes a conversion from your `from` wallet to your `to` wallet at the current rate. Both wallets must exist.',
      '',
      'Send an `Idempotency-Key`: retrying with the same key returns the original conversion (`200`) instead of converting twice.',
    ].join('\n'),
    scope: 'fx:write',
    idempotent: true,
    errors: [422],
    fields: { 'request:reference': 'Your own reference for this conversion. Generated (`tx_…`) when omitted.' },
    requestExample: { from: 'EUR', to: 'XOF', amount: '1000' },
  },

  // ── Wallets & transactions ────────────────────────────────────────────
  'GET /v1/wallets/': {
    tag: 'Wallets',
    operationId: 'listWallets',
    summary: 'List wallets',
    description: '`available` = `balance` − `reserved` (funds held for payouts in progress). Use `available` to decide whether you can pay out.',
    responseExample: { ok: true, data: { items: [walletExample] } },
  },
  'GET /v1/wallets/{id}': {
    tag: 'Wallets',
    operationId: 'getWallet',
    summary: 'Get a wallet',
    errors: [404],
    responseExample: { ok: true, data: walletExample },
  },
  'GET /v1/transactions/': {
    tag: 'Transactions',
    operationId: 'listTransactions',
    summary: 'List transactions',
    description: 'Every payin, payout, conversion, transfer, fee and refund on your account, most recent first. Paginate with `cursor` / `nextCursor`.',
    fields: {
      'param:q': 'Free-text search on reference and description.',
      'param:rail': 'Filter by rail: `momo` (mobile money), `bank` or `stablecoin`.',
      'param:from': 'Only transactions created at or after this date.',
      'param:to': 'Only transactions created before this date.',
    },
    enumOnly: { 'param:rail': ['momo', 'bank', 'stablecoin'] },
    dropParams: ['page', 'pageSize'],
    dropResponse: ['total', 'page', 'totalPages'],
    responseExample: { ok: true, data: { items: [transactionExample], nextCursor: 'cmgx2k1qv0000s60fzz9y8x7w' } },
  },
  'GET /v1/transactions/{id}': {
    tag: 'Transactions',
    operationId: 'getTransaction',
    summary: 'Get a transaction',
    errors: [404],
    dropResponse: ['hasCertificate', 'fromWalletId', 'toWalletId'],
  },

  // ── Networks & status ─────────────────────────────────────────────────
  'GET /v1/networks/': {
    tag: 'Networks',
    operationId: 'listNetworks',
    summary: 'List available networks',
    description: 'Mobile money networks you can use right now, per direction. A network is usable when it is in `supported` and not in `unavailable` (temporary maintenance).',
    response: {
      type: 'object',
      properties: {
        ok: { type: 'boolean' },
        data: {
          type: 'object',
          properties: {
            supported: {
              type: 'object',
              description: 'Mobile money networks routable per direction.',
              properties: {
                payin: { type: 'array', items: { $ref: '#/components/schemas/SupportedNetwork' } },
                payout: { type: 'array', items: { $ref: '#/components/schemas/SupportedNetwork' } },
              },
            },
            unavailable: {
              type: 'object',
              description: 'Networks temporarily unavailable (maintenance) per direction.',
              properties: {
                payin: { type: 'array', items: { $ref: '#/components/schemas/Network' } },
                payout: { type: 'array', items: { $ref: '#/components/schemas/Network' } },
              },
            },
          },
        },
      },
    },
    responseExample: {
      ok: true,
      data: {
        supported: {
          payin: [{ code: 'MTN_BJ', currency: 'XOF', country: 'BJ' }, { code: 'WAVE_SN', currency: 'XOF', country: 'SN' }],
          payout: [{ code: 'MTN_BJ', currency: 'XOF', country: 'BJ' }],
        },
        unavailable: { payin: [], payout: ['WAVE_SN'] },
      },
    },
  },
  'GET /status/': {
    tag: 'Status',
    operationId: 'getStatus',
    summary: 'Get platform status',
    description: 'Live status of KryptaPay services. Public — no API key needed.',
    auth: 'none',
  },
}

// Former name of "Create a payin": same request and response, listed as
// deprecated until direct charge stops on this path (1 January 2027).
operations['POST /v1/payins/checkout'] = {
  ...operations['POST /v1/payins/'],
  operationId: 'createPayinCheckoutDeprecated',
  summary: 'Create a payin (deprecated path)',
  deprecated: true,
  description: [
    '**Deprecated.** Former path of [Create a payin](/api-reference/payins/create): `POST /v1/payins/checkout` **will no longer accept direct charge payins from 1 January 2027**. Until then it behaves exactly like `POST /v1/payins` and its responses carry a `Deprecation: true` header.',
    '',
    'Switch to `POST /v1/payins`: only the URL changes, the request and response stay the same.',
  ].join('\n'),
}
