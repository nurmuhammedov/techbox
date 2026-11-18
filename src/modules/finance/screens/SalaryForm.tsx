import {useData, useSearchParams} from 'hooks'
import {useParams} from 'react-router-dom'
import FormPage from '../components/FormPage'
import {amounts, AsideTitle, CURRENCIES, cur, Fact, isoDate, labelOf, Note, PAYMENT_METHODS, SALARY_TYPES, today} from '../helpers'

type Row = Record<string, any>

const EmployeePanel = ({values}: {values: Row}) => {
	const period = isoDate(values.period)?.slice(0, 7)
	const {data} = useData<Row>('accounting/salaries/summary', !!values.employee,
		{employee: values.employee, ...(period ? {month: period} : {})})
	return (
		<>
			<AsideTitle>Xodim hisob-kitobi</AsideTitle>
			{!values.employee ? <span style={{color: '#94a3b8'}}>Xodimni tanlang</span> : <>
				<Fact label={period ? 'Shu davrda avval to‘langan' : 'Avval to‘langan'} value={amounts(data?.total)}/>
				<Fact label="Joriy to‘lov" value={values.amount ? cur(values.amount, values.currency) : '-'}/>
				<Fact label="Turi" value={values.payment_type ? labelOf(SALARY_TYPES, values.payment_type) : '-'}/>
			</>}
			<Note>Oylik va avans uchun hisobot davri majburiy.</Note>
		</>
	)
}

const SalaryForm = () => {
	const {id} = useParams()
	const {paramsObject: {employee}} = useSearchParams()
	return (
		<FormPage
			title={id ? 'Maosh to‘lovini tahrirlash' : 'Maosh to‘lash'}
			endpoint="accounting/salaries"
			id={id}
			back="/accounting/salaries"
			defaults={{payment_type: 'monthly', period: today().slice(0, 8) + '01', employee: employee ? Number(employee) : undefined, amount: '', currency: 'uzs', date: today(), payment_method: undefined, document_number: '', comment: ''}}
			fields={(v) => [
				{name: 'employee', label: 'Xodim', type: 'select', required: true, span: 8, source: {endpoint: 'accounting/employees/select', label: (r) => r.label}},
				{name: 'payment_type', label: 'Maosh turi', type: 'select', options: SALARY_TYPES, required: true},
				{name: 'period', label: 'Hisobot davri', type: 'date', required: v.payment_type === 'monthly' || v.payment_type === 'advance'},
				{name: 'amount', label: 'To‘lov summasi', type: 'number', required: true},
				{name: 'currency', label: 'Valyuta', type: 'select', options: CURRENCIES, required: true},
				{name: 'date', label: 'To‘lov sanasi', type: 'date', required: true},
				{name: 'payment_method', label: 'To‘lov turi', type: 'select', options: PAYMENT_METHODS, required: true},
				{name: 'document_number', label: 'Hujjat raqami'},
				{name: 'comment', label: 'Izoh', span: 12}
			]}
			aside={(v) => <EmployeePanel values={v}/>}
		/>
	)
}

export default SalaryForm
