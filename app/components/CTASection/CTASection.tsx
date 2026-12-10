import { Button } from "@/components/design-system/actions/Button";
import styles from './styles.module.css'

export default function CTASection() {
    return (
     <div
     className={styles.container}
     >
      <h2>Read Enough? Ready to Start a Project!</h2>
        <Button size="lg" href="/start-a-project">
          Click here to get started
        </Button>
     </div>
    )
}
