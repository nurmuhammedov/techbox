import {useData, useSearchParams} from 'hooks'
import {useParams} from 'react-router-dom'
import FormPage from '../components/FormPage'
import {API, AsideTitle, cur, DEPARTMENTS, Fact, money, Note, num, today} from '../helpers'

type Row = Record<string, any>

// Server bilan bir xil hisob (ko'rsatish uchun); saqlanganda summa serverda qayta hisoblanadi
const calc = (v: Row) => {
	const base = Number(num(v.base_amount) || 0), rate = Number(num(v.rate) || 0), days = Number(num(v.days) || 0)
	const q = Number(num(v.quantity) || 0), unit = Number(num(v.unit_price) || 0), cap = Number(num(v.cap_percent) || 0)
	let a = base
	if (v.method === 'percent') a = base * rate / 100
	if (v.method === 'daily_percent') a = base * rate / 100 * days
	if (v.method === 'daily_fixed') a = unit * days
	if (v.method === 'per_unit') a = q * unit
	if (v.method !== 'fixed' && cap && base) a = Math.min(a, base * cap / 100)
	return Math.round(a * 100) / 100
}

const EFFECT: Record<string, string> = {
	customer: 'Tasdiqlangandan keyin mijoz qarzdorligiga qo‘shiladi.',
	worker: 'Tasdiqlangandan keyin tanlangan oy maoshidan ushlanadi.',
	seller: 'Tasdiqlangandan keyin tanlangan oy maoshidan (bonusidan) ushlanadi.',
	logistics: 'Haydovchi xodim bo‘lsa — maoshidan; tashqi tashuvchi bo‘lsa — keyingi to‘lovdan ushlanadi.',
	supplier: 'Tasdiqlangandan keyin ta’minotchi kreditorligidan (keyingi to‘lovdan) ushlanadi.'
}

const PenaltyForm = () => {
	const {id} = useParams()
	const {paramsObject: {subject, customer, reason}} = useSearchParams()
	const {data: meta} = useData<Row>(`${API}/penalties/meta`)
	return (
		<FormPage
			title={id ? 'Jarimani tahrirlash' : 'Jarima qo‘shish'}
			endpoint={`${API}/penalties`}
			id={id}
			back="/acc/staff/penalties"
			submitLabel="Saqlash"
			defaults={{date: today(), subject: subject || 'customer', reason: reason || undefined,
				customer: customer ? Number(customer) : undefined, employee: undefined,
				supplier: undefined, transport: undefined, order: undefined, counterparty: '', department: undefined, basis: '',
				description: '', method: 'fixed', base_amount: '', rate: '', days: '', quantity: '', unit_price: '', cap_percent: '',
				deduct_period: null, manual_amount: '', override_reason: '', documents: []}}
			toForm={(d) => ({...d, manual_amount: d.override_reason ? d.amount : ''})}
			toPayload={(p) => {
				const out: Row = {...p}
				;['base_amount', 'rate', 'quantity', 'unit_price'].forEach(k => { if (out[k] === null || out[k] === '') out[k] = '0' })
				if (out.days === null || out.days === '') out.days = 0
				;['customer', 'employee', 'supplier', 'transport', 'order', 'cap_percent', 'deduct_period'].forEach(k => { if (out[k] === '' || out[k] === undefined) out[k] = null })
				if (!out.manual_amount) delete out.manual_amount
				if (!out.department) out.department = ''
				return out
			}}
			fields={(v) => {
				const s = v.subject
				const m = v.method
				const reasons = (meta?.reasons?.[s] ?? []) as Row[]
				const employee = s === 'worker' || s === 'seller' || s === 'logistics'
				return [
					{name: 'subject', label: 'Subyekt turi', type: 'select', required: true, options: meta?.subjects ?? []},
					{name: 'reason', label: 'Sabab', type: 'select', required: true, options: reasons},
					{name: 'date', label: 'Sana', type: 'date', required: true},
					...(s === 'customer' ? [{name: 'customer', label: 'Mijoz', type: 'select' as const, required: true, span: 8,
						source: {endpoint: 'services/customers/select', label: (r: Row) => r.label}}] : []),
					...(s === 'supplier' ? [{name: 'supplier', label: 'Ta’minotchi', type: 'select' as const, required: true, span: 8,
						source: {endpoint: `${API}/suppliers/select`, label: (r: Row) => r.label}}] : []),
					...(employee ? [{name: 'employee', label: s === 'logistics' ? 'Haydovchi (xodim)' : s === 'seller' ? 'Sotuvchi' : 'Xodim',
						type: 'select' as const, required: s !== 'logistics', span: 8, source: {endpoint: `${API}/employees/select`, label: (r: Row) => r.label}}] : []),
					...(s === 'logistics' ? [
						{name: 'counterparty', label: 'Tashqi tashuvchi (xodim bo‘lmasa)'},
						{name: 'transport', label: 'Transport', type: 'select' as const,
							source: {endpoint: 'logistics/transports/select', label: (r: Row) => [r.plate_number, r.model_name].filter(Boolean).join(' · ')}}] : []),
					...(s === 'worker' ? [{name: 'department', label: 'Bo‘lim', type: 'select' as const, options: DEPARTMENTS}] : []),
					...(employee ? [{name: 'deduct_period', label: 'Ushlanadigan oy (istalgan kuni)', type: 'date' as const}] : []),
					{name: 'order', label: s === 'customer' ? 'Mijoz buyurtmasi' : 'Buyurtma', type: 'select',
						disabled: s === 'customer' && !v.customer,
						source: {endpoint: `${API}/orders/select${s === 'customer' && v.customer ? `?customer=${v.customer}` : ''}`, label: (r: Row) => r.label}},
					{name: 'basis', label: s === 'supplier' ? 'Xarid / shartnoma' : 'Asos (hujjat)'},
					{name: 'description', label: 'Tafsilot', placeholder: '45 daqiqa, 300 dona'},
					{name: 'method', label: 'Hisoblash usuli', type: 'select', required: true, options: meta?.methods ?? []},
					...(m === 'fixed' ? [{name: 'base_amount', label: 'Jarima summasi', type: 'number' as const, required: true}] : []),
					...(m === 'percent' || m === 'daily_percent' ? [
						{name: 'base_amount', label: s === 'supplier' ? 'Partiya qiymati' : 'Asos summa (qarz, buyurtma)', type: 'number' as const, required: true},
						{name: 'rate', label: m === 'daily_percent' ? 'Kuniga (%)' : 'Stavka (%)', type: 'number' as const, required: true}] : []),
					...(m === 'daily_percent' || m === 'daily_fixed' ? [{name: 'days', label: 'Kunlar', type: 'number' as const, required: true}] : []),
					...(m === 'daily_fixed' ? [{name: 'unit_price', label: 'Kuniga summa', type: 'number' as const, required: true}] : []),
					...(m === 'per_unit' ? [
						{name: 'quantity', label: 'Miqdor (dona, kg)', type: 'number' as const, required: true},
						{name: 'unit_price', label: 'Birlik narxi', type: 'number' as const, required: true}] : []),
					...(m !== 'fixed' && m !== 'per_unit' && m !== 'daily_fixed' ? [{name: 'cap_percent', label: 'Maksimal (% asos summadan)', type: 'number' as const}] : []),
					{name: 'manual_amount', label: 'Summani qo‘lda o‘zgartirish', type: 'number'},
					{name: 'override_reason', label: 'O‘zgartirish sababi', span: 8}
				]
			}}
			aside={(v) => {
				const a = calc(v)
				const manual = Number(num(v.manual_amount) || 0)
				return (
					<>
						<AsideTitle>Avtomatik hisob-kitob</AsideTitle>
						<Fact label="Hisoblangan jarima" value={<span style={{color: '#b91c1c', fontSize: '1.4rem'}}>{cur(a)}</span>}/>
						{manual > 0 && <Fact label="Qo‘lda o‘zgartirilgan" value={`${money(manual)} so‘m`}/>}
						<Fact label="Moliyaviy ta’sir" value={EFFECT[v.subject] ?? '-'}/>
						<Note>Jarima avtomatik hisoblanadi, lekin avtomatik tasdiqlanmaydi. Kirituvchi uni o‘zi tasdiqlay olmaydi; qo‘lda o‘zgartirilsa sababi majburiy.</Note>
					</>
				)
			}}
		/>
	)
}

export default PenaltyForm
