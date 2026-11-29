// Styles
import './ChepioTechFooter.css';

export function ChepioTechFooter() {
  return (
    <footer className="chepio-footer">
      <div className="chepio-footer__inner">
        <a href="https://chepio.tech" target="_blank" rel="noopener noreferrer" aria-label="Developed by Chepio">
          <img src={import.meta.env.BASE_URL + 'images/chepio-tech/logo_designed.svg'} alt="chepio.tech" width="96" height="24" />
        </a>
      </div>
    </footer>
  );
}
