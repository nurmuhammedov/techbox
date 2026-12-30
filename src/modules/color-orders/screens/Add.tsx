import {Button, Card, DatePicker, Form, Input, NumberFormattedInput, PageTitle, Select} from 'components'
import {BUTTON_THEME, FIELD} from 'constants/fields'
import {useAdd, useData} from 'hooks'
import {ISelectOption} from 'interfaces/form.interface'
import {AsideTitle, cur, Fact, isoDate, Note, num, Page} from 'modules/acc/helpers'
import {useMemo} from 'react'
import {Controller, useForm} from 'react-hook-form'
import {useNavigate} from 'react-router-dom'
import {decimalToInteger, getSelectValue} from 'utilities/common'
import {IColorBoxModel, KINDS, ORDERS_API} from '../helpers'

interface IForm {
	customer: number | null
	box_model_id: number | null
	quantity: string
	unit_price: string
	kind: string
	due_date: string | null
	note: string
}

const REQUIRED = 'Majburiy maydon'
const positive = (v: string) => Number(num(v)) > 0 || 'Musbat son kiriting'

const Add = () => {
	const navigate = useNavigate()
	const {mutateAsync: send, isPending: isSending} = useAdd(ORDERS_API, 'Buyurtma yuborildi')
	const {control, handleSubmit, watch, setValue, formState: {errors}} = useForm<IForm>({
		defaultValues: {customer: null, box_model_id: null, quantity: '', unit_price: '', kind: 'own', due_date: null, note: ''}
	})
	const {customer, box_model_id: modelId, quantity, unit_price: ownPrice} = watch()

	const {data: customers = []} = useData<ISelectOption[]>('services/customers/select')
	const {data: models = [], isFetching, isError, isSuccess} = useData<IColorBoxModel[]>(
		`${ORDERS_API}box-models/`, !!customer, {customer: customer ?? undefined}
	)
	const modelOptions = useMemo<ISelectOption[]>(
		() => models.map(m => ({value: m.id, label: [m.name, m.size, m.layers ? `${m.layers} qatlam` : ''].filter(Boolean).join(' · ')})),
		[models]
	)
	const model = models.find(m => m.id === modelId)
	const price = Number(num(ownPrice)) || Number(model?.price ?? 0)
	const total = price * Number(num(quantity))

	const submit = (form: IForm) => send({
		customer: form.customer,
		box_model_id: form.box_model_id,
		box_model_name: model?.name ?? '',
		quantity: Number(num(form.quantity)),
		unit_price: num(form.unit_price) || null,
		kind: form.kind,
		due_date: isoDate(form.due_date) ?? null,
		note: form.note.trim()
	}).then(() => navigate('/color-orders')).catch(() => undefined) // the interceptor has shown the reason

	return (
		<Page>
			<PageTitle title="Tsvetnoy sexga buyurtma">
				<div className="flex gap-lg align-center">
					<Button onClick={() => navigate('/color-orders')} theme={BUTTON_THEME.OUTLINE}>Back</Button>
					<Button type={FIELD.BUTTON} disabled={isSending || isFetching} onClick={handleSubmit(submit)}>Yuborish</Button>
				</div>
			</PageTitle>
			<div className="flex gap-lg flex-1" style={{minHeight: 0, overflowY: 'auto'}}>
				<Card style={{padding: '1.5rem', flex: 1, minWidth: 0}}>
					<Form className="grid gap-xl flex-0" onSubmit={e => e.preventDefault()}>
						<div className="span-6">
							<Controller name="customer" control={control} rules={{required: REQUIRED}} render={({field: {value, ref, onChange, onBlur}}) => (
								<Select id="customer" ref={ref} label="Mijoz *" options={customers} error={errors.customer?.message} onBlur={onBlur}
								        value={getSelectValue(customers, value as number)} defaultValue={getSelectValue(customers, value as number)}
								        handleOnChange={(v) => {
									        onChange(v)
									        setValue('box_model_id', null)
								        }}/>
							)}/>
						</div>
						<div className="span-6">
							<Controller name="box_model_id" control={control} rules={{required: REQUIRED}} render={({field: {value, ref, onChange, onBlur}}) => (
								<Select id="box_model_id" ref={ref} label="Quti modeli *" options={modelOptions} error={errors.box_model_id?.message} onBlur={onBlur}
								        disabled={!customer || isFetching || !models.length}
								        value={getSelectValue(modelOptions, value as number)} defaultValue={getSelectValue(modelOptions, value as number)}
								        handleOnChange={onChange}/>
							)}/>
						</div>
						{!!customer && isError && <div className="span-12"><Note>Tsvetnoy sex bilan aloqa yo‘q, quti modellarini olib bo‘lmadi. Birozdan keyin qayta urinib ko‘ring.</Note></div>}
						{!!customer && isSuccess && !models.length && <div className="span-12"><Note>Bu mijozning tsvetnoy sexda quti modeli yo‘q. Avval modelni u yerda ochish kerak.</Note></div>}
						<div className="span-4">
							<Controller name="quantity" control={control} rules={{required: REQUIRED, validate: positive}} render={({field}) => (
								<NumberFormattedInput id="quantity" label="Soni (dona) *" maxLength={9} allowDecimals={false} error={errors.quantity?.message} {...field}/>
							)}/>
						</div>
						<div className="span-4">
							<Controller name="unit_price" control={control}
							            rules={{validate: v => v ? positive(v) : !!model?.price || !model || 'Modelda narx yo‘q, narxni kiriting'}}
							            render={({field}) => (
								            <NumberFormattedInput id="unit_price" label={model?.price ? 'Kelishilgan narx (dona)' : 'Narxi (dona)'} maxLength={13}
								                                  placeholder={model?.price ? cur(model.price) : ''} error={errors.unit_price?.message} {...field}/>
							            )}/>
						</div>
						<div className="span-4">
							<Controller name="due_date" control={control} render={({field: {value, ref, onChange, onBlur}}) => (
								<DatePicker id="due_date" ref={ref} label="Muddati" value={value} onChange={onChange} onBlur={onBlur}/>
							)}/>
						</div>
						<div className="span-4">
							<Controller name="kind" control={control} render={({field: {value, ref, onChange, onBlur}}) => (
								<Select id="kind" ref={ref} label="Turi" options={KINDS} onBlur={onBlur} value={getSelectValue(KINDS, value)}
								        defaultValue={getSelectValue(KINDS, value)} handleOnChange={onChange}/>
							)}/>
						</div>
						<div className="span-8">
							<Controller name="note" control={control} render={({field}) => (
								<Input id="note" type={FIELD.TEXT} label="Izoh" {...field}/>
							)}/>
						</div>
					</Form>
				</Card>
				<Card screen={false} style={{padding: '1.5rem', width: '24rem', flexShrink: 0, alignSelf: 'flex-start'}}>
					<AsideTitle>Buyurtma</AsideTitle>
					<Fact label="Model" value={model?.name ?? '-'}/>
					<Fact label="O‘lchami" value={model?.size || '-'}/>
					<Fact label="Bugungi narxi" value={model ? model.price ? cur(model.price) : 'Belgilanmagan' : '-'}/>
					<Fact label="Soni" value={quantity ? `${decimalToInteger(num(quantity))} dona` : '-'}/>
					<Fact label="Summa (QQSsiz)" value={total ? cur(total) : '-'}/>
					<Note>Buyurtma tsvetnoy sex rahbari tasdiqlagandan keyin ishga tushadi.</Note>
				</Card>
			</div>
		</Page>
	)
}

export default Add
