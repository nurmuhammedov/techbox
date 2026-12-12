import {Card, NumberFormattedInput} from 'components'
import {useData, useSearchParams} from 'hooks'
import {useEffect, useState} from 'react'
import {useParams} from 'react-router-dom'
import FormPage from '../components/FormPage'
import {API, AsideTitle, CURRENCIES, cur, date, Authority, Fact, money, num, PAYMENT_METHODS, RECEIPT_SOURCES, today} from '../helpers'

type Row = Record<string, any>

const TH = {textAlign: 'left' as const, padding: '.6rem .8rem', fontSize: '.75rem', color: '#64748b', textTransform: 'uppercase' as const, fontWeight: 600}
const TD = {padding: '.6rem .8rem', borderTop: '1px solid var(--gray-pale, #e2e8f0)', fontSize: '.9rem'}

// Kirimni buyurtmalarga taqsimlash: har qatorga «shu kirimdan» summa; qolgani mijoz avansi
const Allocation = ({customer, amount, alloc, setAlloc}: {customer?: number, amount: number, alloc: Record<number, string>,
	setAlloc: (a: Record<number, string>) => void}) => {
	const {data} = useData<Row>(`${API}/receipts/customer/${customer}`, !!customer)
	const items: Row[] = data?.open_items ?? []
	const used = Object.values(alloc).reduce((a, v) => a + Number(v || 0), 0)
	if (!customer) return null
	return (
		<Card screen={false} style={{padding: '1.25rem 1.5rem'}}>
			<b style={{color: '#1e293b'}}>Kirimni buyurtmalarga taqsimlash</b>
			<div style={{color: '#64748b', fontSize: '.85rem', margin: '.3rem 0 .8rem'}}>
				Bu kirim qaysi buyurtma qarzini yopishini kiriting. Taqsimlanmagan qism eng eski qarzlarga yoki mijoz avansiga o‘tadi.
			</div>
			{items.length ? (
				<table style={{width: '100%', borderCollapse: 'collapse'}}>
					<thead><tr>
						<th style={TH}>Buyurtma</th><th style={TH}>Sana</th><th style={TH}>Jami summa</th><th style={TH}>Qolgan qarz</th>
						<th style={TH}>Shu kirimdan</th><th style={TH}>To‘lovdan keyin</th>
					</tr></thead>
					<tbody>
					{items.map(i => {
						const v = Number(alloc[i.sold_order] || 0)
						const after = Number(i.left) - v
						return (
							<tr key={i.sold_order}>
								<td style={TD}>{i.label}</td><td style={TD}>{date(i.date)}</td>
								<td style={TD}>{money(i.total)}</td><td style={TD}>{money(i.left)}</td>
								<td style={{...TD, width: '13rem'}}>
									<NumberFormattedInput id={`alloc-${i.sold_order}`} value={alloc[i.sold_order] ?? ''} allowDecimals={true}
									                      disableGroupSeparators={false} placeholder="0"
									                      onChange={(e) => setAlloc({...alloc, [i.sold_order]: e})}/>
								</td>
								<td style={{...TD, color: after <= 0 ? '#15803d' : after < 0 ? '#b91c1c' : undefined}}>
									{after <= 0 ? '0 · yopildi' : money(after)}
								</td>
							</tr>
						)
					})}
					<tr>
						<td style={{...TD, fontWeight: 600}} colSpan={4}>Jami taqsimlangan / mijoz avansi</td>
						<td style={{...TD, fontWeight: 600, color: used > amount ? '#b91c1c' : undefined}}>{money(used)}</td>
						<td style={{...TD, fontWeight: 600}}>{money(Math.max(amount - used, 0))}</td>
					</tr>
					</tbody>
				</table>
			) : <span style={{color: '#94a3b8'}}>Mijozning to‘lanmagan buyurtmasi yo‘q — kirim avans sifatida saqlanadi.</span>}
		</Card>
	)
}

const Aside = ({values}: {values: Row}) => {
	const {data} = useData<Row>(`${API}/receipts/customer/${values.customer}`, !!values.customer)
	const amount = Number(num(values.amount) || 0)
	if (!values.customer) return <><AsideTitle>Mijoz hisob-kitobi</AsideTitle><span style={{color: '#94a3b8'}}>Mijozni tanlang</span></>
	const debt = Number(data?.debt ?? 0)
	return (
		<>
			<AsideTitle>Mijoz hisob-kitobi</AsideTitle>
			<Fact label="Avvalgi qarzdorlik" value={cur(debt)}/>
			<Fact label="Joriy kirim" value={<span style={{color: '#15803d'}}>{cur(amount, values.currency)}</span>}/>
			<Fact label="Ortiqcha (avans)" value={cur(Math.max(amount - debt, 0) + Number(data?.advance ?? 0))}/>
			<Fact label="Qoladigan qarz" value={cur(Math.max(debt - amount, 0))}/>
			<Authority rows={[['Kiritadi', 'Buxgalter'], ['Tasdiqlash', 'kerak emas — saqlanganda hisobga olinadi'], ['Bekor qiladi', 'Buxgalter, sababi bilan']]}
			           note="Kirim kassaga tushgan pul, shuning uchun alohida tasdiqlanmaydi. Bitta to‘lovni bir nechta buyurtmaga taqsimlash mumkin."/>
		</>
	)
}

const ReceiptForm = () => {
	const {id} = useParams()
	const {paramsObject: {customer}} = useSearchParams()
	const [alloc, setAlloc] = useState<Record<number, string>>({})
	const {data: detail} = useData<Row>(`${API}/receipts/${id}`, !!id)
	useEffect(() => {
		if (detail?.orders) setAlloc(Object.fromEntries(detail.orders.map((o: Row) => [o.sold_order, String(o.amount)])))
	}, [detail])
	return (
		<FormPage
			title={id ? 'Kirimni tahrirlash' : 'Kirim qo‘shish'}
			endpoint={`${API}/receipts`}
			id={id}
			back="/acc/money/receipts"
			draft={!id || detail?.status === 'draft'}
			multi={!id}
			onQueued={() => setAlloc({})}
			submitLabel="Saqlash"
			defaults={{source: 'customer_payment', customer: customer ? Number(customer) : undefined, amount: '', date: today(),
				payment_method: undefined, account: undefined, document_number: '', currency: 'uzs', comment: '', receipt_file: null}}
			toForm={(d) => ({...d, receipt_file: d.receipt_file ? {id: d.receipt_file} : null})}
			toPayload={(v) => ({...v, allocations: Object.entries(alloc).filter(([, a]) => Number(a) > 0)
					.map(([so, a]) => ({sold_order: Number(so), amount: num(a)}))})}
			fields={(v) => [
				{name: 'source', label: 'Kirim manbasi', type: 'select', options: RECEIPT_SOURCES, required: true},
				{name: 'customer', label: 'Mijoz', type: 'select', required: v.source !== 'other', span: 8,
					source: {endpoint: 'services/customers/select', label: (r) => r.label}},
				{name: 'amount', label: 'Summa', type: 'number', required: true},
				{name: 'currency', label: 'Valyuta', type: 'select', options: CURRENCIES, required: true},
				{name: 'date', label: 'To‘lov sanasi', type: 'date', required: true},
				{name: 'payment_method', label: 'To‘lov usuli', type: 'select', options: PAYMENT_METHODS, required: true},
				{name: 'account', label: 'Qabul qiluvchi hisob', type: 'select', required: true,
					source: {endpoint: `${API}/accounts/select`, label: (r) => r.label}},
				{name: 'document_number', label: 'Hujjat raqami'},
				{name: 'comment', label: 'Izoh', span: 8},
				{name: 'receipt_file', label: 'To‘lov hujjati', type: 'file', span: 4}
			]}
			below={(v) => v.source !== 'other' && v.currency === 'uzs'
				? <Allocation customer={v.customer} amount={Number(num(v.amount) || 0)} alloc={alloc} setAlloc={setAlloc}/> : null}
			aside={(v) => <Aside values={v}/>}
		/>
	)
}

export default ReceiptForm
