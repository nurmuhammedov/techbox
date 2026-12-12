import {useData, useSearchParams} from 'hooks'
import {useParams} from 'react-router-dom'
import FormPage from '../components/FormPage'
import {API, AsideTitle, CURRENCIES, cur, date, DEPARTMENTS, Fact, isoDate, labelOf, Authority, Leader, money, Note, num, PAYMENT_METHODS, today} from '../helpers'

type Row = Record<string, any>

const Duplicates = ({v}: {v: Row}) => {
	const amount = num(v.amount)
	const {id} = useParams()
	const {data} = useData<Row>(`${API}/expenses/duplicates`, !!amount && !!(v.supplier || v.counterparty),
		{amount, supplier: v.supplier, counterparty: v.counterparty, date: isoDate(v.date), exclude: id})
	const m: Row[] = data?.matches ?? []
	return m.length ? (
		<Note style={{background: '#fef3c7', color: '#92400e', marginTop: '1rem'}}>
			Shunga o‘xshash chiqim topildi: {m.map(x => `${x.number} · ${x.counterparty} · ${money(x.amount)} · ${date(x.date)}`).join('; ')}. Takroriy kiritilmaganini tekshiring.
		</Note>
	) : null
}

const ExpenseForm = () => {
	const {id} = useParams()
	const {paramsObject: {category}} = useSearchParams()
	const {data: cats = []} = useData<Row[]>(`${API}/categories`)
	const list = cats as Row[]
	const preset = list.find(c => c.code === category)?.id
	return (
		<FormPage
			key={id || preset || 'new'}
			title={id ? 'Chiqimni tahrirlash' : 'Chiqim qo‘shish'}
			endpoint={`${API}/expenses`}
			id={id}
			back="/acc/money/expenses"
			draft
			multi={!id}
			submitLabel="Tasdiqlashga yuborish"
			defaults={{date: today(), category: preset, subcategory: undefined, description: '', supplier: undefined, counterparty: '',
				amount: '', currency: 'uzs', payment_method: undefined, account: undefined, department: undefined, order: undefined,
				responsible: undefined, due_date: null, purpose: '', comment: '', quantity: '', unit: '', unit_price: '',
				transport: undefined, receipt_file: null}}
			toForm={(d) => ({...d, quantity: d.quantity ?? '', unit_price: d.unit_price ?? '', receipt_file: d.receipt_file ? {id: d.receipt_file} : null})}
			toPayload={(p) => {
				const out = {...p}
				;['subcategory', 'supplier', 'account', 'order', 'responsible', 'transport', 'quantity', 'unit_price', 'due_date', 'payment_method', 'department']
					.forEach(k => {
						if (out[k] === undefined || out[k] === '') out[k] = k === 'payment_method' || k === 'department' ? '' : null
					})
				return out
			}}
			fields={(v) => {
				const cat = list.find(c => c.id === v.category)
				const raw = cat?.code === 'raw_material'
				const subs = (cat?.subcategories ?? []).filter((x: Row) => x.is_active).map((x: Row) => ({value: x.id, label: x.name}))
				return [
					{name: 'date', label: 'Xarajat sanasi', type: 'date', required: true},
					{name: 'category', label: 'Kategoriya', type: 'select', required: true, options: list.map(c => ({value: c.id, label: c.name}))},
					{name: 'subcategory', label: 'Sub-kategoriya', type: 'select', options: subs},
					{name: 'description', label: 'Xarajat turi / tavsif', required: true, span: 8, placeholder: 'Masalan: Karton rulon'},
					{name: 'supplier', label: 'Ta’minotchi (kreditor)', type: 'select', source: {endpoint: `${API}/suppliers/select`, label: (r) => r.label}},
					{name: 'counterparty', label: 'Kontragent'},
					{name: 'amount', label: 'Summa', type: 'number', required: true},
					{name: 'currency', label: 'Valyuta', type: 'select', options: CURRENCIES, required: true},
					...(raw ? [
						{name: 'quantity', label: 'Miqdor', type: 'number' as const},
						{name: 'unit', label: 'O‘lchov (kg, dona …)'},
						{name: 'unit_price', label: 'Birlik narxi', type: 'number' as const}
					] : []),
					{name: 'payment_method', label: 'To‘lov usuli', type: 'select', options: PAYMENT_METHODS},
					{name: 'account', label: 'Kassa / bank hisobi', type: 'select', source: {endpoint: `${API}/accounts/select`, label: (r) => r.label}},
					{name: 'department', label: 'Bo‘lim', type: 'select', options: DEPARTMENTS},
					{name: 'order', label: 'Ishlab chiqarish buyurtmasi (tannarx uchun)', type: 'select', source: {endpoint: `${API}/orders/select`, label: (r) => r.label}},
					{name: 'responsible', label: 'Mas’ul shaxs', type: 'select', source: {endpoint: `${API}/employees/select`, label: (r) => r.label}},
					{name: 'due_date', label: 'To‘lov muddati', type: 'date'},
					...(cat?.code === 'logistics' ? [{name: 'transport', label: 'Transport', type: 'select' as const,
						source: {endpoint: 'logistics/transports/select', label: (r: Row) => [r.plate_number, r.model_name].filter(Boolean).join(' · ')}}] : []),
					{name: 'purpose', label: 'Xarajat maqsadi', span: 12},
					{name: 'receipt_file', label: 'Hujjat yoki chek', type: 'file', span: 6},
					{name: 'comment', label: 'Izoh', span: 6}
				]
			}}
			aside={(v) => {
				const cat = list.find(c => c.id === v.category)
				return (
					<>
						<AsideTitle>Xarajat xulosasi</AsideTitle>
						<Fact label="Kategoriya" value={cat?.name ?? '-'}/>
						<Fact label="Kontragent" value={v.counterparty || '-'}/>
						<Fact label="Summa" value={v.amount ? cur(num(v.amount), v.currency) : '-'}/>
						<Fact label="Bo‘lim" value={v.department ? labelOf(DEPARTMENTS, v.department) : '-'}/>
						<Fact label="To‘lov usuli" value={v.payment_method ? labelOf(PAYMENT_METHODS, v.payment_method) : '-'}/>
						<Authority rows={[['Kiritadi', 'Buxgalter'], ['Tasdiqlaydi', <Leader key="l"/>], ['To‘laydi', 'Buxgalter — tasdiqdan keyin']]}
						           note="Kirituvchi o‘z chiqimini tasdiqlay olmaydi. Qoralama hech qayerda hisobga olinmaydi."/>
						<Duplicates v={v}/>
					</>
				)
			}}
		/>
	)
}

export default ExpenseForm
