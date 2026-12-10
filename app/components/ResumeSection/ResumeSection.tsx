import { Button } from "@/components/design-system/actions/Button";
import styles from './styles.module.css'

/** The home page's last block, on white: the résumé (app/resume) in a new tab. */
export default function ResumeSection() {
    return (
        <div className={styles.container} data-surface="paper">
            <h2>Want the Full Story?</h2>
            <Button size="lg" href="/resume" target="_blank" rel="noopener noreferrer">
                View / Download Resume
            </Button>
        </div>
    )
}
