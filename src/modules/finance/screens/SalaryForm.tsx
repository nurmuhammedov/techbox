import {useData, useSearchParams} from 'hooks'
import {useParams} from 'react-router-dom'
import FormPage from '../components/FormPage'
import {amounts, CURRENCIES, cur, Fact, isoDate, labelOf, Note, Panel, PAYMENT_METHODS, SALARY_TYPES, today} from '../helpers'

type Row = Record<string, any>

const EmployeePanel = ({values}: {values: Row}) => {
	const period = isoDate(values.period)?.slice(0, 7)
	const {data} = useData<Row>('accounting/salaries/summary', !!values.employee,
		{employee: values.employee, ...(period ? {month: period} : {})})
	return (
		<>
			<Panel title="Xodim hisob-kitobi">
				{!values.employee ? <span style={{color: '#94a3b8'}}>Xodimni tanlang</span> : <>
					<Fact label={period ? 'Shu davrda avval to‘langan' : 'Avval to‘langan (jami)'} value={amounts(data?.total)}/>
					<Fact label="Joriy to‘lov" value={values.amount ? cur(values.amount, values.currency) : '-'}/>
					<Fact label="Turi" value={values.payment_type ? labelOf(SALARY_TYPES, values.payment_type) : '-'}/>
				</>}
			</Panel>
			<Note>To‘lov turi: naqd, pul o‘tkazish yoki karta. Oylik va avans uchun hisobot davri (oy) majburiy.</Note>
		</>
	)
}

const SalaryForm = () => {
	const {id} = useParams()
	const {paramsObject: {employee}} = useSearchParams()
	return (
		<FormPage
			title={id ? 'Maosh to‘lovini tahrirlash' : 'Maosh to‘lash'}
			subtitle="Xodimga berilgan pulni sana va to‘lov usuli bilan qayd eting."
			endpoint="accounting/salaries"
			id={id}
			back="/accounting/salaries"
			submitLabel="To‘lovni saqlash"
			defaults={{payment_type: 'monthly', period: today().slice(0, 8) + '01', employee: employee ? Number(employee) : undefined, amount: '', currency: 'uzs', date: today(), payment_method: undefined, document_number: '', comment: ''}}
			fields={(v) => [
				{name: 'payment_type', label: 'Maosh turi', type: 'select', options: SALARY_TYPES, required: true},
				{name: 'period', label: 'Hisobot davri (oyning istalgan kuni)', type: 'date', required: v.payment_type === 'monthly' || v.payment_type === 'advance'},
				{name: 'employee', label: 'Xodim', type: 'select', required: true, span: 12, source: {endpoint: 'accounting/employees/select', label: (r) => r.label}},
				{name: 'amount', label: 'To‘lov summasi', type: 'number', required: true, span: 4},
				{name: 'currency', label: 'Valyuta', type: 'select', options: CURRENCIES, required: true, span: 3},
				{name: 'date', label: 'To‘lov sanasi', type: 'date', required: true, span: 5},
				{name: 'payment_method', label: 'To‘lov turi', type: 'select', options: PAYMENT_METHODS, required: true},
				{name: 'document_number', label: 'Hujjat raqami', placeholder: 'K-2026-015'},
				{name: 'comment', label: 'Izoh', span: 12}
			]}
			aside={(v) => <EmployeePanel values={v}/>}
		/>
	)
}

export default SalaryForm
