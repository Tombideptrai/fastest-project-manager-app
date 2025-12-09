import { Link } from "react-router-dom";

function NotFound() {
    return (
        <div style={{ 
            textAlign: "center", 
            marginTop: "100px", 
            color: "var(--main-text)" 
        }}>
            <h1 style={{ fontSize: "3rem", marginBottom: "10px" }}>404</h1>
            <p style={{ fontSize: "1.2rem", marginBottom: "20px" }}>Page Not Found</p>
            <p style={{ color: "var(--secondary-text)" }}>
                The page you are looking for does not exist.
            </p>
            <br />
            <Link 
                to="/" 
                style={{ 
                    color: "white", 
                    backgroundColor: "var(--button-color)", 
                    padding: "10px 20px", 
                    borderRadius: "6px",
                    textDecoration: "none",
                    fontWeight: "bold"
                }}
            >
                Go Back Home
            </Link>
        </div>
    );
}

export default NotFound;