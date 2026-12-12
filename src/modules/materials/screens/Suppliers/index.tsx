import {yupResolver} from '@hookform/resolvers/yup'
import {
	Button,
	Card,
	DeleteButton,
	DeleteModal,
	EditButton,
	EditModal,
	Modal,
	NumberFormattedInput,
	Pagination,
	ReactTable,
	Form,
	Input
} from 'components'
import {FIELD} from 'constants/fields'
import {supplierSchema} from 'helpers/yup'
import {useAdd, useDetail, usePaginatedData, usePagination, useSearchParams, useUpdate} from 'hooks'
import {useEffect, useMemo} from 'react'
import {Controller, useForm} from 'react-hook-form'
import {useTranslation} from 'react-i18next'
import {Column} from 'react-table'

interface ISupplierRow {
	id: number
	name: string
	opening_debt?: number | string | null
}

const Index = () => {
	const {t} = useTranslation()
	const {page, pageSize} = usePagination()
	const {removeParams, paramsObject: {updateId = undefined}} = useSearchParams()

	const {data, totalPages, isPending: isLoading, refetch} = usePaginatedData<ISupplierRow[]>(
		'products/suppliers',
		{
			page,
			page_size: pageSize
		}
	)

	const {
		handleSubmit: handleAddSubmit,
		control: addControl,
		reset: resetAdd,
		register: registerAdd,
		formState: {errors: addErrors}
	} = useForm({
		mode: 'onTouched',
		defaultValues: {name: '', opening_debt: null as number | null},
		resolver: yupResolver(supplierSchema)
	})

	const columns: Column<ISupplierRow>[] = useMemo(() => [
		{
			Header: t('№'),
			accessor: (_: ISupplierRow, index: number) => ((page - 1) * pageSize) + (index + 1),
			style: {
				width: '3rem',
				textAlign: 'center'
			}
		},
		{
			Header: `${t('Name')}`,
			accessor: (row) => row?.name
		},
		{
			Header: t('Initial debt'),
			accessor: (row) => {
				const val = Number(row?.opening_debt || 0)
				return val ? `${val.toLocaleString('ru-RU')} ${t("so'm")}` : '—'
			}
		},
		{
			Header: t('Actions'),
			accessor: (row) => (
				<div className="flex items-start gap-lg">
					<EditButton id={row.id}/>
					<DeleteButton id={row.id}/>
				</div>
			)
		}
	], [page, pageSize, t])

	const {
		handleSubmit: handleEditSubmit,
		control: editControl,
		reset: resetEdit,
		register: registerEdit,
		formState: {errors: editErrors}
	} = useForm({
		mode: 'onTouched',
		defaultValues: {name: '', opening_debt: null as number | null},
		resolver: yupResolver(supplierSchema)
	})

	const {mutateAsync, isPending: isAdding} = useAdd('products/suppliers')
	const {mutateAsync: update, isPending: isUpdating} = useUpdate('products/suppliers/', updateId)
	const {data: detail, isPending: isDetailLoading} = useDetail<ISupplierRow>('products/suppliers/', updateId)

	useEffect(() => {
		if (detail?.name) {
			resetEdit({
				name: detail.name,
				opening_debt: detail.opening_debt != null ? Number(detail.opening_debt) : null
			})
		}
	}, [detail, resetEdit])

	return (
		<>
			<Card>
				<ReactTable columns={columns} data={data} isLoading={isLoading}/>
			</Card>
			<Pagination totalPages={totalPages}/>

			<Modal title="Add supplier" id="suppliers" style={{height: '28rem'}}>
				<Form
					onSubmit={handleAddSubmit(async (data) => {
						await mutateAsync(data)
						resetAdd()
						removeParams('modal')
						await refetch()
					})}
				>
					<Input
						id="name"
						type={FIELD.TEXT}
						label="Name"
						error={addErrors?.name?.message}
						{...registerAdd('name')}
					/>
					<Controller
						control={addControl}
						name="opening_debt"
						render={({field}) => (
							<NumberFormattedInput
								id="opening_debt"
								allowDecimals={true}
								label="Initial debt (before system)"
								placeholder="0"
								error={addErrors?.opening_debt?.message}
								{...field}
							/>
						)}
					/>
					<Button style={{marginTop: 'auto'}} type={FIELD.SUBMIT} disabled={isAdding}>
						Save
					</Button>
				</Form>
			</Modal>

			<EditModal isLoading={isDetailLoading} style={{height: '28rem'}}>
				<Form
					onSubmit={handleEditSubmit(async (data) => {
						await update(data)
						resetEdit()
						removeParams('modal', 'updateId')
						await refetch()
					})}
				>
					<Input
						id="name"
						type={FIELD.TEXT}
						label="Name"
						error={editErrors?.name?.message}
						{...registerEdit('name')}
					/>
					<Controller
						control={editControl}
						name="opening_debt"
						render={({field}) => (
							<NumberFormattedInput
								id="edit_opening_debt"
								allowDecimals={true}
								label="Initial debt (before system)"
								placeholder="0"
								error={editErrors?.opening_debt?.message}
								{...field}
							/>
						)}
					/>

					<Button style={{marginTop: 'auto'}} type={FIELD.SUBMIT} disabled={isUpdating}>
						Save
					</Button>
				</Form>
			</EditModal>

			<DeleteModal endpoint="products/suppliers/" onDelete={() => refetch()}/>
		</>
	)
}

export default Index