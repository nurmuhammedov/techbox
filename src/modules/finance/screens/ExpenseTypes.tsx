import {useSearchParams} from 'hooks'
import {useCallback} from 'react'
import Crud from 'modules/logistics/components/Crud'
import {QuerySelect, SearchFilter} from '../components/Filters'
import {Badge, index, Page, UNITS} from '../helpers'

type Row = Record<string, any>

const STATUS = [{value: 'true', label: 'Faol'}, {value: 'false', label: 'Nofaol'}]

const ExpenseTypes = () => {
	const {paramsObject: {search, is_active}} = useSearchParams()
	const columns = useCallback((page: number, size: number) => [
		index(page, size),
		{Header: 'Xarajat turi', accessor: (r: Row) => r.name},
		{Header: 'O‘lchov birligi', accessor: (r: Row) => r.unit},
		{Header: 'Izoh', accessor: (r: Row) => r.comment || '-'},
		{Header: 'Xarajatlar', accessor: (r: Row) => r.expenses_count ?? 0},
		{Header: 'Holati', accessor: (r: Row) => r.is_active ? <Badge label="Faol" color="#15803d"/> : <Badge label="Nofaol" color="#6b7280"/>}
	], [])
	return (
		<Page>
		<Crud
			endpoint="accounting/expense-categories"
			addLabel="Xarajat turi qo‘shish"
			columns={columns}
			params={{search, is_active}}
			toolbar={<>
				<SearchFilter placeholder="Xarajat turi"/>
				<QuerySelect query="is_active" options={[{value: '', label: 'Holati: barchasi'}, ...STATUS]}/>
			</>}
			toForm={(r) => ({...r, is_active: r.is_active ? 'true' : 'false'})}
			fields={[
				{name: 'name', label: 'Xarajat turi nomi', required: true, span: 6},
				{name: 'unit', label: 'O‘lchov birligi', type: 'select', options: UNITS, required: true, span: 3},
				{name: 'is_active', label: 'Holati', type: 'select', options: STATUS, span: 3},
				{name: 'comment', label: 'Izoh', span: 12}
			]}
		/>
		</Page>
	)
}

export default ExpenseTypes
