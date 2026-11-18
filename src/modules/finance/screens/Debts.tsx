import {DetailButton} from 'components'
import {useData, useSearchParams} from 'hooks'
import {useMemo} from 'react'
import {useNavigate} from 'react-router-dom'
import {Column} from 'react-table'
import DataTable from '../components/DataTable'
import {FilterRow, QuerySelect, SearchFilter} from '../components/Filters'
import {AmountsCell, date, DEBT_STATUSES, Stats, StatCard, Page, StatAmount} from '../helpers'

type Row = Record<string, any>

const Debts = () => {
	const navigate = useNavigate()
	const {paramsObject: {search, status}} = useSearchParams()
	const {data: summary} = useData<Row>('accounting/debts/summary')
	const columns = useMemo<Column<Row>[]>(() => [
		{Header: 'Mijoz', accessor: (r: Row) => r.company_name},
		{Header: 'Telefon raqami', accessor: (r: Row) => r.phone || '-'},
		{Header: 'Sotilgan tovarlar', accessor: (r: Row) => <AmountsCell v={r.sales}/>},
		{Header: 'To‘langan', accessor: (r: Row) => <AmountsCell v={r.paid}/>},
		{Header: 'Qarzdorlik', accessor: (r: Row) => <AmountsCell v={r.debt}/>},
		{Header: 'Oxirgi to‘lov', accessor: (r: Row) => <span style={{whiteSpace: 'nowrap'}}>{date(r.last_payment_date)}</span>},
		{Header: 'Amallar', accessor: (r: Row) => <DetailButton onClick={() => navigate(`${r.id}`)}/>}
	], [navigate])
	return (
		<Page>
			<Stats>
				<StatCard label="Jami sotuv" value={<StatAmount v={summary?.sales}/>}/>
				<StatCard label="Jami to‘langan" value={<StatAmount v={summary?.paid}/>}/>
				<StatCard label="Umumiy qarzdorlik" value={<StatAmount v={summary?.debt}/>}
				          hint={summary ? `${summary.debtors_count} ta qarzdor mijoz` : undefined} hintColor="#64748b"/>
			</Stats>
			<DataTable
				endpoint="accounting/debts"
				params={{search, status}}
				columns={columns}
				filters={<FilterRow>
					<SearchFilter placeholder="Mijoz yoki STIR"/>
					<QuerySelect query="status" options={DEBT_STATUSES}/>
				</FilterRow>}
			/>
		</Page>
	)
}

export default Debts
