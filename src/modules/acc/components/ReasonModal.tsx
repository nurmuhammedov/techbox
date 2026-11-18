import {Button, Form, Input, Modal} from 'components'
import {BUTTON_THEME, FIELD} from 'constants/fields'
import {useSearchParams} from 'hooks'
import interceptor from 'libraries/interceptor'
import {useState} from 'react'
import {showMessage} from 'utilities/alert'

// Cancel / reject with a reason: opened with ?modal=<id>&target=<record id>, posts {field: text} to url(target)
const ReasonModal = ({id, title, label, url, field = 'reason', button, danger = true, required = true, onDone}: {
	id: string, title: string, label: string, url: (target: string) => string, field?: string, button: string,
	danger?: boolean, required?: boolean, onDone: () => void
}) => {
	const {paramsObject: {target}, removeParams} = useSearchParams()
	const [text, setText] = useState('')
	const [error, setError] = useState('')
	const [busy, setBusy] = useState(false)
	const close = () => {
		setText('')
		setError('')
		removeParams('modal', 'target')
	}
	const submit = () => {
		if (required && !text.trim()) return setError('Sababini yozing')
		setBusy(true)
		interceptor.post(url(String(target)), {[field]: text.trim()})
			.then(() => {
				showMessage('Saqlandi', 'success')
				onDone()
				close()
			})
			.finally(() => setBusy(false))
	}
	return (
		<Modal title={title} id={id} onClose={close} style={{width: '48rem', height: '24rem'}}>
			<Form className="flex flex-col gap-lg" onSubmit={(e) => {
				e.preventDefault()
				submit()
			}}>
				<Input id={`${id}-text`} label={label} value={text} error={error}
				       onChange={(e) => {
					       setText(e.target.value)
					       setError('')
				       }}/>
				<div className="flex justify-end gap-lg">
					<Button type={FIELD.BUTTON} theme={BUTTON_THEME.OUTLINE} onClick={close}>Bekor qilish</Button>
					<Button type={FIELD.SUBMIT} theme={danger ? BUTTON_THEME.DANGER : BUTTON_THEME.PRIMARY} disabled={busy}>{button}</Button>
				</div>
			</Form>
		</Modal>
	)
}

export default ReasonModal
