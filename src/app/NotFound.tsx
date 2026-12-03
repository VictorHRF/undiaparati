import { Link } from 'react-router'
import { Illustration } from '../components/illustrations/Illustration'

export function NotFound({ admin }: { admin?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-3 p-8 text-center">
      <Illustration name="cards" className="h-24 w-24" />
      <h1 className="text-2xl text-plum">Este camino no existe</h1>
      <Link to={admin ? '/admin' : '/cumpleanera'} className="font-semibold text-rose-deep underline">
        Volver al inicio
      </Link>
    </div>
  )
}
