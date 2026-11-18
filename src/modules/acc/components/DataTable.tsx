import {Card, Pagination, ReactTable} from 'components'
import {usePaginatedData, usePagination} from 'hooks'
import {ReactNode, useMemo} from 'react'
import {Column} from 'react-table'
import {index} from '../helpers'

type Row = Record<string, any>

// The Clients page layout: filters in the card, the table under them, pagination below the card
const DataTable = ({endpoint, params, columns, filters, numbered = true}: {
	endpoint: string,
	params?: Record<string, unknown>,
	columns: Column<Row>[],
	filters?: ReactNode,
	numbered?: boolean
}) => {
	const {page, pageSize} = usePagination()
	const {data, totalPages, isPending} = usePaginatedData<Row[]>(endpoint, {page, page_size: pageSize, ...params})
	const cols = useMemo(() => numbered ? [index(page, pageSize), ...columns] : columns, [numbered, page, pageSize, columns])
	return (
		<>
			<Card>
				{filters}
				<ReactTable columns={cols} data={data} isLoading={isPending}/>
			</Card>
			<Pagination totalPages={totalPages}/>
		</>
	)
}

export default DataTable
