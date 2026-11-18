import {useData} from 'hooks'
import {useParams} from 'react-router-dom'
import FormPage from '../components/FormPage'
import {cur, Fact, Note, Panel, today} from '../helpers'

type Row = Record<string, any>
const EXAMPLE = 10000000

const RateForm = () => {
	const {id} = useParams()
	const {data: customer} = useData<Row>(`accounting/leader/customers/${id}`, !!id)
	if (!customer) return null
	const current = customer.rate === null || customer.rate === undefined ? 'belgilanmagan' : `${Number(customer.rate)}%`
	return (
		<FormPage
			title="Kelishilgan foizni o‘zgartirish"
			endpoint="accounting/customer-rates"
			back={`/leader-customers/${id}`}
			submitLabel="Foizni saqlash"
			defaults={{customer: Number(id), customer_name: customer.company_name, current_rate: current, rate: '', effective_from: today(), reason: ''}}
			fields={[
				{name: 'customer_name', label: 'Mijoz', disabled: true},
				{name: 'current_rate', label: 'Amaldagi foiz', disabled: true},
				{name: 'rate', label: 'Yangi foiz (%)', type: 'number', required: true},
				{name: 'effective_from', label: 'Amal qilish sanasi', type: 'date', required: true},
				{name: 'reason', label: 'O‘zgarish sababi', required: true, span: 12, placeholder: 'Masalan: yangi shartnoma asosida'}
			]}
			toPayload={(v) => ({...v, customer: Number(id)})}
			aside={(v) => {
				const rate = Number(v.rate || 0)
				return (
					<>
						<Panel title="Yangi kelishuv bo‘yicha">
							<Fact label="Naqd tushum (namuna)" value={cur(EXAMPLE)}/>
							<Fact label="Yangi foiz" value={`${rate}%`}/>
							<Fact label="Ulush" value={cur(Math.round(EXAMPLE * rate) / 100)}/>
							<Fact label="Qarzni yopadi" value={cur(EXAMPLE - Math.round(EXAMPLE * rate) / 100)}/>
						</Panel>
						<Note>Yangi foiz amal qilish sanasidan keyingi naqd tushumlarga qo‘llanadi. Oldingi tushumlarning foizi va summalari o‘zgarmaydi.</Note>
					</>
				)
			}}
		/>
	)
}

export default RateForm
