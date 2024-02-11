import React from 'react';
import { FaCalendarAlt, FaChartBar, FaChevronLeft, FaChevronRight, FaRegSun, FaStickyNote, FaTachometerAlt, FaWrench } from 'react-icons/fa';
import './Sidebar.css'; // Import the CSS file

const Sidebar = () => {
  return (
    <div className='sidebar'>
      <div className='section'>
      <div className='header'>
        {/* <div className='logo'> */}
        <h1 className='admin-panel'>Admin panel</h1>
        {/* </div> */}
      </div>
      </div>
      
      <div className='section'>
        <FaTachometerAlt color='white' />
        <p className='text-bold text-white'>Dashboard</p>
      </div>
      
      <div className='section'>
        <p className='interface-title'>INTERFACE</p>
        <div className='subsection'>
          <div className='flex items-center'>
            <FaRegSun color='white'/>
            <p className='text-normal text-white'>Pages</p>
          </div>
          <FaChevronRight color='white' />
        </div>
        <div className='flex items-center'>
          <FaChartBar color='white'/>
          <p className='text-normal text-white'>Charts</p>
          {/* <p className='text-normal text-white'>Utilities</p> */}
        </div>
      </div>
      
      <div className='section' style={{backgroundColor:'#4E73DF'}}>
        <p className='section-title'>ADDONS</p>
        <div className='flex items-center'>
          <FaWrench color='white'/>
          {/* <p className='section-title'>Charts</p> */}
          <p className='text-normal text-white'>Utilities</p>
        </div>
        <div className='subsection'>
          <div className='flex items-center'>
            <FaCalendarAlt color='white'/>
            <p className='text-normal text-white'>Tables</p>
          </div>
          <FaChevronRight color='white' />
        </div>
      </div>






      <div className='flex items-center justify-center pt-[15px]'>
        <div className='h-[40px] w-[40px] bg-[E3C5EC1 rounded-full flex items-center justify-center cursor-pointer'>
          <FaChevronLeft color='white' />
        </div>
        <button className='bg-[#17A63 text-white flex items-center justify-center  h-[30px] w full rounded'>Upgrade</button>
      </div>









      
      
      {/* <div className='section'>
        <p className='section-title'>ADDONS</p>
        <div className='subsection'>
          <div className='flex items-center'>
            <FaStickyNote color='white'/>
            <p className='text-normal text-white'> components</p>
          </div>
          <FaChevronRight color='white' />
        </div>
      </div> */}
      
      {/* <div className='section'>
        <p className='section-title'>INTERFACE</p>
        <div className='subsection'>
          <div className='flex items-center'>
            <FaWrench color='white'/>
            <p className='text-normal text-white'> components</p>
          </div>
          <FaChevronRight color='white' />
        </div>
      </div> */}
    </div>
  );
};

export default Sidebar;
 

// import './Sidebar.css'

// import {FaChartBar, FaChevronRight, FaRegSun, FaStickyNote, FaTachometerAlt, FaWrench} from 'react-icons/fa'

// const Sidebar = () => {
//   return (
//     <div className='sidebar'>
//     {/* // <div className='bg-[#4E73DF] h-screen px-[25px]'> */}
//       <div className='Components'>
//         <h1 className='text-white text-[20px] leading-[24px] font-extrabold cursor-pointer'>Admin panel</h1>
//       </div>
//       {/* Dashboard Section */}
//       <div className='flex items-center gap-[15px] py={[20px]} border-b-[1px] border-[#EDEDED]/[0.3]'>
//         <FaTachometerAlt color='white' />
//         <p className='text-[14px] leading-[20px] font-bold text-white'>Dashboard</p>
//       </div>
//       {/* Interface Section */}
//       <div className='pt-[15px] border-b-[1px] border=[#EDEDED]/[0.3]'>
//         <p className='text-[10px] font-extrabold leading-[16px] text-white/[0.4]'>INTERFACE</p>
//         {/* ... (Interface content) */}
//       </div>
//       {/* Charts Section */}
//       <div className='pt-[15px] border-b-[1px] border=[#EDEDED]/[0.3]'>
//         <p className='text-[10px] font-extrabold leading-[16px] text-white/[0.4]'>Charts</p>
//         {/* ... (Charts content) */}
//       </div>
//       {/* Addons Section */}
//       <div className='pt-[15px] border-b-[1px] border=[#EDEDED]/[0.3]'>
//         <p className='text-[10px] font-extrabold leading-[16px] text-white/[0.4]'>ADDONS</p>
//         {/* ... (Addons content) */}
//       </div>
//       {/* Another Interface Section */}
//       <div className='pt-[15px] border-b-[1px] border=[#EDEDED]/[0.3]'>
//         <p className='text-[10px] font-extrabold leading-[16px] text-white/[0.4]'>INTERFACE</p>
//         {/* ... (Another Interface content) */}
//       </div>
//     </div>
//   )
// }

// export default Sidebar;


















// import React from 'react'
// import {FaChartBar, FaChevronRight, FaRegSun, FaStickyNote, FaTachometerAlt, FaWrench} from 'react-icons/fa'

// const Sidebar = () => {
//   return (
//     <div className='bg-[#4E73DF] h-screen px-[25px]'>
//       <div className='px-[15px] py-[30px] flex items-center border-b-[1px] border-[#EDEDED]/[0.3]'>
//         <h1 className='text-white text-[20px] leading-[24px] font-extrabold cursor-pointer'>Admin panel</h1>
//       </div>
//       <div className='flex items-center gap-[15px] py=[20px] border-b-[1px] border-[#EDEDED]/[0.3]'>
//       <FaTachometerAlt color='white' />
//       <p className='text-[14px] leading-[20px] font-bold text-white'>Dashboard</p>
      
//       </div>
//       <div className='pt-[15px] border-b-[1px] border=[#EDEDED]/[0.3]'>
//         <p className='text-[10px] font-extrabold leading-[16px] text-white/[0.4]'>INTERFACE</p>
//         <div className='flex items-center justify-between gap [10px] py [15px] cursor-pointer'>
//            <div className='flex items-center gap-[10px]'>
//            <FaRegSun color='white'/>
//           <p className='text-[14px] leading-[20px] font-normal text-white'>Pages</p>
//            </div>
//            <FaChevronRight color='white' />
//         </div>
//       </div>
//       <div className='pt-[15px] border-b-[1px] border=[#EDEDED]/[0.3]'>
//         <p className='text-[10px] font-extrabold leading-[16px] text-white/[0.4]'>Charts</p>
//         <div className='flex items-center justify-between gap [10px] py [15px] cursor-pointer'>
//           <div className='flex items-center gap-[10px]'>
//           <FaChartBar color='white'/>
//           <p className='text-[14px] leading-[20px] font-normal text-white'>Tables</p>
//           </div>
//           <FaChevronRight color='white' />
//         </div>
//         <div className='flex items-center gap-[10px]'>
//           <FaChartBar color='white'/>
//           <p className='text-[14px] leading-[20px] font-normal text-white'>Utilities</p>
//           </div>
//       </div>

//       <div className='pt-[15px] border-b-[1px] border=[#EDEDED]/[0.3]'>
//         <p className='text-[10px] font-extrabold leading-[16px] text-white/[0.4]'>ADDONS</p>
//         <div className='flex items-center justify-between gap [10px] py [15px] cursor-pointer'>
//         <div className='flex items-center gap-[10px]'>
//         <FaStickyNote color='white'/>
//           <p className='text-[14px] leading-[20px] font-normal text-white'> components</p>
//         </div>
//         <FaChevronRight color='white' />
//         </div>
//       </div>
//       <div className='pt-[15px] border-b-[1px] border=[#EDEDED]/[0.3]'>
//         <p className='text-[10px] font-extrabold leading-[16px] text-white/[0.4]'>INTERFACE</p>
//         <div className='flex items-center justify-between gap [10px] py [15px] cursor-pointer'>
//           <div className='flex items-center gap-[10px]'>
//           <FaWrench color='white'/>
//           <p className='text-[14px] leading-[20px] font-normal text-white'> components</p>
//           </div>
//           <FaChevronRight color='white' />
//         </div>
//       </div>
//     </div>
//   )
// }

// export default Sidebar
