// Wraps async functions to automatically catch errors so we don't have to write try/catch in every controller
const catchAsync = (fn) => {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
};
export default catchAsync;
