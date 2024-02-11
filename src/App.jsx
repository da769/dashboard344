import React from 'react';
import './App.css';
import Sidebar from './components/Sidebar';
import DashboardView from './components/DashboardView';
import { Outlet } from 'react-router-dom';

function App() {
  return (
    <div className="flex">
      <div className='sidebar-container'>
        <Sidebar />
      </div>
      <div className='basis-[88%] border h-[100vh] overflow-scroll'>
      <DashboardView />
      </div>
      {/* <div className='MainDash'>MainDash</div> */}
      <div className=''>
        <Outlet></Outlet>
      </div>
    </div>
  );
}

export default App;





// import './App.css'
// import Sidebar from './components/Sidebar'

// function App() {
//   return(
//     <div className="flex">
//     <div className='basis-[12%] h-[100vh] border'>
//      <Sidebar />
//     </div>
//     <div className='basis-[88%] border'>d</div>
//   </div>
//   )
// }

// export default App
