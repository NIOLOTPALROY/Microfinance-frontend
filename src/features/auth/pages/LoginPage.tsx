import GrowthHero from "../components/GrowthHero";
import SignInForm from "../components/SignInForm";
import "../styles/login-page.css";

function LoginPage() {
  return (
    <main className="login-shell">
      <GrowthHero />

      <section className="form-panel" aria-label="Sign in">
        <SignInForm />

        <footer className="form-footer">
          <span>© 2026 AM Door To Door Micro Foundation</span>
          <nav aria-label="Legal">
            <span aria-hidden="true">·</span>
            <a href="mailto:privacy@doortodoor.com">Privacy</a>
            <span aria-hidden="true">·</span>
            <a href="mailto:legal@doortodoor.com">Terms</a>
          </nav>
        </footer>
      </section>
    </main>
  );
}

export default LoginPage;
