import useAppContext from 'hooks/useAppContext'
import {useMemo} from 'react'
import {allowedMenu} from 'utilities/authentication'


export default function useSideMenu() {
	const {user} = useAppContext()

	return useMemo(() => (user ? allowedMenu(user.role, user.categories || []) : []), [user])
}
