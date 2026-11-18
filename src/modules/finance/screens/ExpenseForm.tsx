import {useData} from 'hooks'
import {useParams} from 'react-router-dom'
import FormPage from '../components/FormPage'
import {CURRENCIES, cur, Fact, labelOf, money, Note, Panel, PAYMENT_METHODS, today} from '../helpers'

type Row = Record<string, any>

const ExpenseForm = () => {
	const {id} = useParams()
	const {data: categories = []} = useData<Row[]>('accounting/expense-categories/select')
	const unitOf = (cat: unknown) => (categories as Row[]).find(c => c.value === cat)?.unit ?? ''
	return (
		<FormPage
			title={id ? 'Xarajatni tahrirlash' : 'Xarajat qo‘shish'}
			subtitle="To‘langan summani xarajat turi va hujjat bilan qayd eting."
			endpoint="accounting/expenses"
			id={id}
			back="/accounting/expenses"
			submitLabel="Xarajatni saqlash"
			defaults={{category: undefined, date: today(), quantity: '', amount: '', currency: 'uzs', payment_method: undefined, transport: undefined, purpose: '', comment: '', receipt_file: null}}
			toForm={(d) => ({...d, quantity: d.quantity ?? '', receipt_file: d.receipt_file ? {id: d.receipt_file} : null})}
			fields={(v) => [
				{name: 'category', label: 'Xarajat turi', type: 'select', required: true, options: (categories as Row[]).map(c => ({value: c.value, label: c.label}))},
				{name: 'date', label: 'To‘lov sanasi', type: 'date', required: true},
				{name: 'quantity', label: `Miqdor${unitOf(v.category) ? ` (${unitOf(v.category)})` : ''}`, type: 'number', span: 4},
				{name: 'amount', label: 'To‘langan summa', type: 'number', required: true, span: 4},
				{name: 'currency', label: 'Valyuta', type: 'select', options: CURRENCIES, required: true, span: 4},
				{name: 'payment_method', label: 'To‘lov turi', type: 'select', options: PAYMENT_METHODS, required: true},
				{name: 'transport', label: 'Transport', type: 'select', source: {endpoint: 'logistics/transports/select', label: (r) => [r.plate_number, r.model_name].filter(Boolean).join(' · ')}},
				{name: 'purpose', label: 'To‘lov maqsadi', required: true, span: 12, placeholder: 'Masalan: transport uchun benzin quyish'},
				{name: 'comment', label: 'Izoh', span: 12},
				{name: 'receipt_file', label: 'Chek yoki to‘lov topshiriqnomasi', type: 'file', span: 12}
			]}
			aside={(v) => (
				<>
					<Panel title="To‘lov xulosasi">
						<Fact label="Xarajat turi" value={(categories as Row[]).find(c => c.value === v.category)?.label ?? '-'}/>
						<Fact label="Miqdor" value={v.quantity ? `${money(v.quantity)} ${unitOf(v.category)}` : '-'}/>
						<Fact label="Summa" value={v.amount ? cur(v.amount, v.currency) : '-'}/>
						<Fact label="To‘lov turi" value={v.payment_method ? labelOf(PAYMENT_METHODS, v.payment_method) : '-'}/>
					</Panel>
					<Note>Miqdor va to‘langan pul alohida kiritiladi, xizmat uchun miqdor ixtiyoriy. Xarajat turi nomi va o‘lchov birligi yozuvda saqlanadi: keyin tur o‘zgartirilsa ham bu xarajat o‘zgarmaydi.</Note>
				</>
			)}
		/>
	)
}

export default ExpenseForm
