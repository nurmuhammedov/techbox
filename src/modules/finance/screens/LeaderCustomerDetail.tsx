import {Button, Card, PageTitle, ReactTable, Tab} from 'components'
import {BUTTON_THEME} from 'constants/fields'
import {useData, useSearchParams} from 'hooks'
import {useMemo} from 'react'
import {useNavigate, useParams} from 'react-router-dom'
import {Column} from 'react-table'
import {date, labelOf, PAYMENT_METHODS, Stats, StatCard, Money, Page, StatAmount} from '../helpers'

type Row = Record<string, any> & {id: string | number}

const LeaderCustomerDetail = () => {
	const {id} = useParams()
	const navigate = useNavigate()
	const {paramsObject: {tab = 'incomes'}} = useSearchParams()
	const {data} = useData<Row>(`accounting/leader/customers/${id}`, !!id)
	const incomeCols = useMemo<Column<Row>[]>(() => [
		{Header: 'Sana', accessor: (r: Row) => <span style={{whiteSpace: 'nowrap'}}>{date(r.date)}</span>},
		{Header: 'Tushum', accessor: (r: Row) => <Money v={r.amount} c={r.currency}/>},
		{Header: 'To‘lov usuli', accessor: (r: Row) => labelOf(PAYMENT_METHODS, r.payment_method)},
		{Header: 'Foiz', accessor: (r: Row) => `${Number(r.rate)}%`},
		{Header: 'Hisoblangan ulush', accessor: (r: Row) => <Money v={r.fee_amount} c={r.currency}/>},
		{Header: 'Qarzdan yopildi', accessor: (r: Row) => <Money v={r.effective_amount} c={r.currency}/>}
	], [])
	const rateCols = useMemo<Column<Row>[]>(() => [
		{Header: 'Amal qilish sanasi', accessor: (r: Row) => date(r.effective_from)},
		{Header: 'Foiz', accessor: (r: Row) => `${Number(r.rate)}%`},
		{Header: 'Sabab', accessor: (r: Row) => r.reason || '-'},
		{Header: 'Kim o‘zgartirgan', accessor: (r: Row) => r.created_by_name || '-'},
		{Header: 'Kiritilgan', accessor: (r: Row) => date(r.created_at)}
	], [])
	if (!data) return null
	return (
		<Page>
			<PageTitle title={data.company_name}>
				<div className="flex gap-lg align-center">
					<Button theme={BUTTON_THEME.OUTLINE} onClick={() => navigate('/leader-customers')}>Back</Button>
					<Button onClick={() => navigate('rate')}>Foizni o‘zgartirish</Button>
				</div>
			</PageTitle>
			<Stats>
				<StatCard label="Kompaniya / STIR" value={<span style={{fontSize: '1.125rem'}}>{[data.company_name, data.stir].filter(Boolean).join(' · ')}</span>}
				          hint={`Mas’ul shaxs: ${data.responsible_person || '-'}`} hintColor="#64748b"/>
				<StatCard label="Kelishilgan foiz" value={data.rate === null ? '-' : `${Number(data.rate)}%`}
				          hint={data.agreement_date ? `Kelishuv: ${date(data.agreement_date)}` : undefined} hintColor="#64748b"/>
				<StatCard label="Qarzdorlik" value={<StatAmount v={data.debt}/>}/>
				<StatCard label="Hisoblangan ulush" value={<StatAmount v={data.fee}/>}/>
			</Stats>
			<Tab fallbackValue="incomes" tabs={[{value: 'incomes', label: 'Tushum va ulush'}, {value: 'rates', label: 'Foiz tarixi'}]}/>
			<Card>
				{tab === 'rates'
					? <ReactTable columns={rateCols} data={(data.rate_history ?? []) as Row[]}/>
					: <ReactTable columns={incomeCols} data={(data.incomes ?? []) as Row[]}/>}
			</Card>
		</Page>
	)
}

export default LeaderCustomerDetail
