export default function Footer() {
    return (
        <footer className="bg-(--black) text-white py-4 mt-auto">
            <div className="container text-center">
                <p>&copy; {new Date().getFullYear()} AS Enterprise. All rights reserved.</p>
            </div>
        </footer>
    );
}