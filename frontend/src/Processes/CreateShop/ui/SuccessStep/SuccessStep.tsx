import styles from "../CreateShop/CreateShop.module.scss"
import { Link } from "react-router-dom"

export default function SuccessStep({ name, pending }: { name: string; pending: boolean }) {
    return <section>
        <h1>Магазин создан!</h1>
        <p>«{name}» {pending ? 'отправлен на проверку. После одобрения витрина станет доступна покупателям.' : 'доступен в разделе «Мои магазины».'}</p>
        <div className={styles.actions}>
        <Link className={`${styles.buttonLink} ${styles.secondary}`} to="/Dashboard/myshops">К моим магазинам</Link></div>
    </section>
}
