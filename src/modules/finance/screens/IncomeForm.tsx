import {useAppContext, useData, useSearchParams} from 'hooks'
import {useParams} from 'react-router-dom'
import FormPage from '../components/FormPage'
import {CURRENCIES, cur, Fact, isLeader, isoDate, Note, Panel, PAYMENT_METHODS, today} from '../helpers'

type Row = Record<string, any>

const Preview = ({values}: {values: Row}) => {
	const {user} = useAppContext()
	const customer = values.customer
	const {data} = useData<Row>(`accounting/incomes/preview/${customer}`, !!customer, {
		amount: values.amount || 0,
		currency: values.currency || 'uzs',
		payment_method: values.payment_method,
		date: isoDate(values.date)
	})
	if (!customer || !data) return <Panel title="Mijoz hisob-kitobi"><span style={{color: '#94a3b8'}}>Mijozni tanlang</span></Panel>
	const c = data.currency
	return (
		<>
			<Panel title={`${data.customer.company_name} hisob-kitobi`}>
				<Fact label="Avvalgi qarzdorlik" value={cur(data.debt_before, c)}/>
				<Fact label="Joriy tushum" value={cur(data.amount, c)}/>
				{isLeader(user) && data.rate !== undefined && Number(data.rate) > 0 &&
					<Fact label={`Ulush (${Number(data.rate)}%)`} value={cur(data.fee_amount, c)}/>}
				<Fact label="Qarzdan yopiladi" value={cur(data.effective_amount, c)}/>
				<Fact label="Qoladigan qarz" value={cur(data.debt_after, c)}/>
			</Panel>
			<Note>Kelishilgan foizni rahbar belgilaydi. Tushum saqlanganda o‘sha kundagi foiz yozuvda saqlanadi, keyin foiz o‘zgarsa ham bu tushum o‘zgarmaydi.</Note>
		</>
	)
}

const IncomeForm = () => {
	const {id} = useParams()
	const {paramsObject: {customer}} = useSearchParams()
	return (
		<FormPage
			title={id ? 'Tushumni tahrirlash' : 'Tushum qo‘shish'}
			subtitle="Mijozdan olingan pulni sana va to‘lov turi bilan kiriting."
			endpoint="accounting/incomes"
			id={id}
			back="/accounting/incomes"
			submitLabel="Tushumni saqlash"
			defaults={{customer: customer ? Number(customer) : undefined, date: today(), amount: '', currency: 'uzs', payment_method: undefined, document_number: '', comment: '', receipt_file: null}}
			toForm={(d) => ({...d, receipt_file: d.receipt_file ? {id: d.receipt_file} : null})}
			fields={[
				{name: 'customer', label: 'Mijoz', type: 'select', required: true, source: {endpoint: 'services/customers/select', label: (r) => r.company_name || r.name}},
				{name: 'date', label: 'Tushum sanasi', type: 'date', required: true},
				{name: 'amount', label: 'Tushum summasi', type: 'number', required: true, span: 4},
				{name: 'currency', label: 'Valyuta', type: 'select', options: CURRENCIES, required: true, span: 3},
				{name: 'payment_method', label: 'To‘lov turi', type: 'select', options: PAYMENT_METHODS, required: true, span: 5},
				{name: 'document_number', label: 'Hujjat raqami', placeholder: 'PT-2026-024'},
				{name: 'comment', label: 'Izoh'},
				{name: 'receipt_file', label: 'To‘lov topshiriqnomasi', type: 'file', span: 12}
			]}
			aside={(v) => <Preview values={v}/>}
		/>
	)
}

export default IncomeForm
