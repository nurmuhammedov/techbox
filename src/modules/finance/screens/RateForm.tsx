import {useData} from 'hooks'
import {useParams} from 'react-router-dom'
import FormPage from '../components/FormPage'
import {AsideTitle, cur, Fact, Note, today} from '../helpers'

type Row = Record<string, any>
const EXAMPLE = 10000000

const RateForm = () => {
	const {id} = useParams()
	const {data: customer} = useData<Row>(`accounting/leader/customers/${id}`, !!id)
	if (!customer) return null
	const current = customer.rate === null || customer.rate === undefined ? 'Belgilanmagan' : `${Number(customer.rate)}%`
	return (
		<FormPage
			title="Kelishilgan foizni o‘zgartirish"
			endpoint="accounting/customer-rates"
			back={`/leader-customers/${id}`}
			defaults={{customer_name: customer.company_name, current_rate: current, rate: '', effective_from: today(), reason: ''}}
			fields={[
				{name: 'customer_name', label: 'Mijoz', disabled: true, span: 6},
				{name: 'current_rate', label: 'Amaldagi foiz', disabled: true, span: 6},
				{name: 'rate', label: 'Yangi foiz (%)', type: 'number', required: true, span: 6},
				{name: 'effective_from', label: 'Amal qilish sanasi', type: 'date', required: true, span: 6},
				{name: 'reason', label: 'O‘zgarish sababi', required: true, span: 12, placeholder: 'Masalan: yangi shartnoma asosida'}
			]}
			toPayload={(v) => ({...v, customer: Number(id)})}
			aside={(v) => {
				const rate = Number(v.rate || 0)
				const fee = Math.round(EXAMPLE * rate) / 100
				return (
					<>
						<AsideTitle>Yangi kelishuv bo‘yicha</AsideTitle>
						<Fact label="Naqd tushum (namuna)" value={cur(EXAMPLE)}/>
						<Fact label="Yangi foiz" value={`${rate}%`}/>
						<Fact label="Ulush" value={cur(fee)}/>
						<Fact label="Qarzni yopadi" value={cur(EXAMPLE - fee)}/>
						<Note>Yangi foiz amal qilish sanasidan keyingi naqd tushumlarga qo‘llanadi. Oldingi tushumlar o‘zgarmaydi.</Note>
					</>
				)
			}}
		/>
	)
}

export default RateForm
