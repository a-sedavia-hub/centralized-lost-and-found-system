
import Navbar from './Navbar'
import Sidebar from './Sidebar'
import Footer from './Footer'

function Layout({ children, showSidebar = true }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <div className="flex flex-1">
        {showSidebar && <Sidebar />}

        <main className="flex-1 p-6">
          {children}
        </main>
      </div>

      <Footer />
    </div>
  )
}       

export default Layout

