import {useData} from 'hooks'
import {useParams} from 'react-router-dom'
import FormPage from '../components/FormPage'
import {AsideTitle, CURRENCIES, cur, Fact, labelOf, money, Note, PAYMENT_METHODS, today} from '../helpers'

type Row = Record<string, any>

const ExpenseForm = () => {
	const {id} = useParams()
	const {data: categories = []} = useData<Row[]>('accounting/expense-categories/select')
	const cats = categories as Row[]
	const unitOf = (cat: unknown) => cats.find(c => c.value === cat)?.unit ?? ''
	return (
		<FormPage
			title={id ? 'Xarajatni tahrirlash' : 'Xarajat qo‘shish'}
			endpoint="accounting/expenses"
			id={id}
			back="/accounting/expenses"
			defaults={{category: undefined, date: today(), quantity: '', amount: '', currency: 'uzs', payment_method: undefined, transport: undefined, purpose: '', comment: '', receipt_file: null}}
			toForm={(d) => ({...d, quantity: d.quantity ?? '', receipt_file: d.receipt_file ? {id: d.receipt_file} : null})}
			fields={(v) => [
				{name: 'category', label: 'Xarajat turi', type: 'select', required: true, options: cats.map(c => ({value: c.value, label: c.label}))},
				{name: 'date', label: 'To‘lov sanasi', type: 'date', required: true},
				{name: 'quantity', label: `Miqdor${unitOf(v.category) ? ` (${unitOf(v.category)})` : ''}`, type: 'number'},
				{name: 'amount', label: 'To‘langan summa', type: 'number', required: true},
				{name: 'currency', label: 'Valyuta', type: 'select', options: CURRENCIES, required: true},
				{name: 'payment_method', label: 'To‘lov turi', type: 'select', options: PAYMENT_METHODS, required: true},
				{name: 'purpose', label: 'To‘lov maqsadi', required: true, span: 8},
				{name: 'transport', label: 'Transport', type: 'select', source: {endpoint: 'logistics/transports/select', label: (r) => [r.plate_number, r.model_name].filter(Boolean).join(' · ')}},
				{name: 'comment', label: 'Izoh', span: 12},
				{name: 'receipt_file', label: 'Chek yoki to‘lov topshiriqnomasi', type: 'file', span: 12}
			]}
			aside={(v) => (
				<>
					<AsideTitle>To‘lov xulosasi</AsideTitle>
					<Fact label="Xarajat turi" value={cats.find(c => c.value === v.category)?.label ?? '-'}/>
					<Fact label="Miqdor" value={v.quantity ? `${money(v.quantity)} ${unitOf(v.category)}` : '-'}/>
					<Fact label="Summa" value={v.amount ? cur(v.amount, v.currency) : '-'}/>
					<Fact label="To‘lov turi" value={v.payment_method ? labelOf(PAYMENT_METHODS, v.payment_method) : '-'}/>
					<Note>Xizmat uchun miqdor ixtiyoriy. Tur nomi va o‘lchov birligi yozuvda saqlanadi.</Note>
				</>
			)}
		/>
	)
}

export default ExpenseForm
