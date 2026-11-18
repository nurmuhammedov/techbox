import {Button, Card, DatePicker, FileUpLoader, Form, Input, NumberFormattedInput, PageTitle, Select} from 'components'
import {BUTTON_THEME, FIELD} from 'constants/fields'
import {useAdd, useData, useDetail, useUpdate} from 'hooks'
import {ISelectOption} from 'interfaces/form.interface'
import {ReactNode, useEffect, useMemo} from 'react'
import {Controller, useForm, useWatch} from 'react-hook-form'
import {useNavigate} from 'react-router-dom'
import {getSelectValue} from 'utilities/common'
import {isoDate, Page} from '../helpers'

type Row = Record<string, any>

export interface IFormField {
	name: string
	label: string
	type?: 'text' | 'number' | 'date' | 'select' | 'file'
	required?: boolean
	options?: ISelectOption[]
	source?: {endpoint: string, label: (row: Row) => string}
	span?: number
	disabled?: boolean
	placeholder?: string
}

interface IProperties {
	title: string
	endpoint: string
	id?: string | number
	fields: IFormField[] | ((values: Row) => IFormField[])
	defaults: Row
	toForm?: (detail: Row) => Row
	toPayload?: (values: Row) => Row
	aside?: (values: Row) => ReactNode
	// under the fields card: e.g. the table that splits a receipt over orders
	below?: (values: Row) => ReactNode
	// adds "Save as draft"; the payload then carries as_draft: true
	draft?: boolean
	submitLabel?: string
	back: string
}

const SourceSelect = ({field, value, onChange, error}: {field: IFormField, value: unknown, onChange: (v: unknown) => void, error?: string}) => {
	const {data = []} = useData<Row[]>(field.source?.endpoint ?? '', !!field.source)
	const options = useMemo<ISelectOption[]>(
		() => field.options ?? (data as Row[]).map(r => 'value' in r ? {value: r.value, label: r.label} : {value: r.id, label: field.source!.label(r)}),
		[data, field]
	)
	return (
		<Select
			id={field.name}
			label={field.label}
			options={options}
			error={error}
			disabled={field.disabled}
			value={getSelectValue(options, value as string)}
			defaultValue={getSelectValue(options, value as string)}
			handleOnChange={(e) => onChange(e)}
		/>
	)
}

// The Add client page layout: back and save in the top bar, the fields in one card, 3 per row
const FormPage = ({title, endpoint, id, fields, defaults, toForm, toPayload, aside, below, draft, submitLabel = 'Save', back}: IProperties) => {
	const navigate = useNavigate()
	const {mutateAsync: add, isPending: isAdding} = useAdd(endpoint)
	const {mutateAsync: update, isPending: isUpdating} = useUpdate(`${endpoint}/`, id, 'patch')
	const {data: detail} = useDetail<Row>(`${endpoint}/`, id, !!id)
	const {handleSubmit, control, reset, setError, formState: {errors}} = useForm<Row>({defaultValues: defaults})
	const values = useWatch({control}) as Row
	// a number field holds "1 200 000"; the payload sends it bare
	const list = typeof fields === 'function' ? fields(values) : fields

	useEffect(() => {
		if (id && detail) reset({...defaults, ...(toForm ? toForm(detail) : detail)})
	}, [id, detail]) // eslint-disable-line

	const onSubmit = (raw: Row, asDraft = false) => {
		let missing = false
		list.forEach(f => {
			const v = raw[f.name]
			if (f.required && (v === undefined || v === null || v === '')) {
				setError(f.name, {message: 'Majburiy maydon'})
				missing = true
			}
		})
		if (missing) return
		const cleaned: Row = {}
		list.forEach(f => {
			let v = raw[f.name]
			if (f.disabled) return
			if (f.type === 'date') v = isoDate(v)
			if (f.type === 'number' && v !== '' && v !== null && v !== undefined) v = String(v).replace(/\s/g, '')
			if (f.type === 'file') v = v && typeof v === 'object' ? v.id : v ?? null
			if (v === undefined) return
			if (v === '' && f.type !== 'text' && f.type !== undefined) v = null
			cleaned[f.name] = v
		})
		const payload = {...(toPayload ? toPayload(cleaned) : cleaned), ...(draft ? {as_draft: asDraft} : {})}
		const request = id ? update(payload) : add(payload)
		request.then(() => navigate(back))
	}

	const render = (f: IFormField) => {
		const label = f.required ? `${f.label} *` : f.label
		return (
			<div key={f.name} className={`span-${f.span ?? 4}`}>
				<Controller
					name={f.name}
					control={control}
					render={({field: {value, onChange, onBlur, ref}}) => {
						const error = errors?.[f.name]?.message as string | undefined
						if (f.type === 'select') return <SourceSelect field={{...f, label}} value={value} onChange={onChange} error={error}/>
						if (f.type === 'date') {
							return <DatePicker ref={ref} id={f.name} label={label} value={value ?? null} onBlur={onBlur}
							                   onChange={onChange} error={error} disabled={f.disabled}/>
						}
						if (f.type === 'number') {
							return <NumberFormattedInput id={f.name} label={label} value={value ?? ''} onBlur={onBlur}
							                             onChange={onChange} error={error} allowDecimals={true} disabled={f.disabled}
							                             disableGroupSeparators={false} placeholder={f.placeholder}/>
						}
						if (f.type === 'file') {
							return <FileUpLoader id={f.name} ref={ref} url="attachments/create" type="image" label={label}
							                     value={value ?? null} onBlur={onBlur} onChange={onChange} error={error}/>
						}
						return <Input id={f.name} type={FIELD.TEXT} label={label} value={value ?? ''} onBlur={onBlur}
						              onChange={onChange} error={error} disabled={f.disabled} placeholder={f.placeholder}/>
					}}
				/>
			</div>
		)
	}

	const saving = id ? isUpdating : isAdding
	return (
		<Page>
			<PageTitle title={title}>
				<div className="flex justify-center gap-lg align-center">
					<Button onClick={() => navigate(back)} theme={BUTTON_THEME.OUTLINE}>Back</Button>
					{draft && <Button type={FIELD.BUTTON} theme={BUTTON_THEME.OUTLINE} disabled={saving}
					                  onClick={handleSubmit((v) => onSubmit(v, true))}>Qoralama sifatida saqlash</Button>}
					<Button type={FIELD.BUTTON} theme={BUTTON_THEME.PRIMARY} disabled={saving} onClick={handleSubmit((v) => onSubmit(v))}>{submitLabel}</Button>
				</div>
			</PageTitle>
			<div className="flex gap-lg flex-1" style={{minHeight: 0, overflowY: 'auto'}}>
				<div className="flex flex-col gap-lg" style={{flex: 1, minWidth: 0}}>
					<Card screen={!below} style={{padding: '1.5rem'}}>
						<Form style={{flex: 0}} className="grid gap-xl" onSubmit={e => e.preventDefault()}>
							{list.map(render)}
						</Form>
					</Card>
					{below?.(values)}
				</div>
				{aside && <Card screen={false} style={{padding: '1.5rem', width: '26rem', flexShrink: 0, alignSelf: 'flex-start'}}>{aside(values)}</Card>}
			</div>
		</Page>
	)
}

export default FormPage
